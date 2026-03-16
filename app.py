from flask import Flask, render_template, jsonify, request, session
from flask_sqlalchemy import SQLAlchemy
from sqlalchemy import or_ # ייבוא חשוב לבדיקה כפולה
from werkzeug.security import generate_password_hash, check_password_hash
import json

app = Flask(__name__)

# הגדרות
app.config['SECRET_KEY'] = 'dev_key_12345' # מומלץ לשנות במעבר לשרת אמיתי
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///quiz_users.db'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

db = SQLAlchemy(app)

# מודל המשתמש
class User(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(50), unique=True, nullable=False)
    password = db.Column(db.String(200), nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False)
    high_score = db.Column(db.Integer, default=0)

# יצירת בסיס הנתונים
with app.app_context():
    db.create_all()

# פונקציות עזר
def load_questions():
    with open('quizzes.json', 'r', encoding='utf-8') as f:
        return json.load(f)

# --- Routes ---

@app.route('/')
def index():
    return render_template('quiz.html')

@app.route('/get_questions')
def get_questions():
    try:
        return jsonify(load_questions())
    except Exception as e:
        return jsonify({"error": "Failed to load questions"}), 500

@app.route('/register', methods=['POST'])
def register():
    data = request.json
    username = data.get('username', '').strip()
    password = data.get('password', '').strip()
    email = data.get('email', '').strip()

    if not all([username, password, email]):
        return jsonify({"success": False, "message": "כל השדות חובה"}), 400

    # בדיקה אם המשתמש קיים (שימוש ב-or_ מייבא מ-sqlalchemy)
    existing_user = User.query.filter(or_(User.username == username, User.email == email)).first()
    if existing_user:
        return jsonify({"success": False, "message": "שם המשתמש או האימייל כבר קיימים"}), 400

    try:
        new_user = User(
            username=username,
            password=generate_password_hash(password),
            email=email
        )
        db.session.add(new_user)
        db.session.commit()

        session['user_id'] = new_user.id
        session['username'] = new_user.username
        return jsonify({"success": True, "username": new_user.username})
    except:
        db.session.rollback()
        return jsonify({"success": False, "message": "שגיאה בבסיס הנתונים"}), 500

@app.route('/login', methods=['POST'])
def login():
    data = request.json
    user = User.query.filter_by(username=data.get('username')).first()

    if user and check_password_hash(user.password, data.get('password')):
        session['user_id'] = user.id
        session['username'] = user.username
        return jsonify({"success": True, "username": user.username})

    return jsonify({"success": False, "message": "פרטים שגויים"}), 401

@app.route('/update_score', methods=['POST'])
def update_score():
    if 'user_id' not in session:
        return jsonify({"success": False}), 401

    new_score = request.json.get('score', 0)
    user = db.session.get(User, session['user_id']) # צורה מודרנית יותר ל-Query.get

    if user and new_score > user.high_score:
        user.high_score = new_score
        db.session.commit()
        return jsonify({"success": True, "new_high_score": True})

    return jsonify({"success": True, "new_high_score": False})

@app.route('/leaderboard')
def get_leaderboard():
    top = User.query.order_by(User.high_score.desc()).limit(5).all()
    return jsonify([{"username": u.username, "score": u.high_score} for u in top])

if __name__ == '__main__':
    app.run(debug=True)
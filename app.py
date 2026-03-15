from flask import Flask, render_template, jsonify
import json
import os

app = Flask(__name__)

# פונקציה לקריאת השאלות מהקובץ ה-JSON שראיתי אצלך
def load_questions():
    with open('quizzes.json', 'r', encoding='utf-8') as f:
        return json.load(f)

@app.route('/')
def index():
    # Flask מחפש אוטומטית בתיקיית templates
    return render_template('quiz.html')

@app.route('/get_questions')
def get_questions():
    # נתיב שיחזיר ל-JavaScript את השאלות מה-JSON
    questions = load_questions()
    return jsonify(questions)

if __name__ == '__main__':
    app.run(debug=True)
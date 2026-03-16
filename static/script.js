// ==========================================
// 1. ניווט ומערכת מסכים
// ==========================================
function navigateTo(screenId) {
    const screens = ['home-screen', 'start-quiz-area', 'quiz-screen', 'result-screen', 'leaderboard-screen'];

    screens.forEach(id => {
        const el = document.getElementById(id);
        if (el) el.classList.add('hidden');
    });

    const activeScreen = document.getElementById(screenId);
    if (activeScreen) {
        activeScreen.classList.remove('hidden');

        // טריק קטן: אם זה מסך התוצאות, נרענן את האנימציות שלו
        if (screenId === 'result-screen') {
            const animatedElements = activeScreen.querySelectorAll('.stat-card, .action-btn');
            animatedElements.forEach(el => {
                el.style.animation = 'none';
                el.offsetHeight; /* Trigger reflow */
                el.style.animation = null;
            });
        }
    }
}

// ==========================================
// 2. משתנים גלובליים
// ==========================================
let questions = [];
let currentIdx = 0;
let score = 0;
let timerInterval;
let timeLeft = 10;
let endTime;
let personalBest = 0; // משתנה לשמירת השיא לאורך הסשן

// ==========================================
// 3. טעינת נתונים ואימות
// ==========================================
async function loadQuestionsFromServer() {
    try {
        const response = await fetch('/get_questions');
        questions = await response.json();
        questions.sort(() => Math.random() - 0.5);
        console.log("Questions loaded!");
    } catch (error) {
        console.error("Error loading questions:", error);
    }
}
loadQuestionsFromServer();

async function handleAuth() {
    const isRegister = document.getElementById('tab-register').classList.contains('active');
    const msgElement = document.getElementById('auth-message');
    msgElement.classList.add('hidden');

    let username, password, email;
    if (isRegister) {
        username = document.getElementById('reg-username').value.trim();
        password = document.getElementById('reg-password').value.trim();
        email = document.getElementById('reg-email').value.trim();
    } else {
        username = document.getElementById('login-username').value.trim();
        password = document.getElementById('login-password').value.trim();
    }

    if (!username || !password || (isRegister && !email)) {
        showAuthMessage("חובה למלא את כל השדות", "error");
        return;
    }

    try {
        const endpoint = isRegister ? '/register' : '/login';
        const response = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password, email })
        });
        const data = await response.json();
        if (data.success) {
            showAuthMessage("הצלחה!", "success");
            setTimeout(() => {
                document.getElementById('user-greeting').innerText = data.username;
                navigateTo('start-quiz-area');
            }, 1000);
        } else {
            showAuthMessage(data.message, "error");
        }
    } catch (err) {
        showAuthMessage("שגיאת שרת", "error");
    }
}

// ==========================================
// 4. לוגיקת המשחק (החלק שחזר)
// ==========================================
async function startQuiz() {
    if (questions.length === 0) await loadQuestionsFromServer();
    if (questions.length > 0) {
        currentIdx = 0;
        score = 0;
        navigateTo('quiz-screen');
        showQuestion();
    }
}

function showQuestion() {
    const q = questions[currentIdx];
    startTimer();

    document.getElementById('question-text').innerText = q.question;
    document.getElementById('question-counter').innerText = `שאלה ${currentIdx + 1} מתוך ${questions.length}`;

    const container = document.getElementById('options-container') || document.querySelector('.options-grid');
    container.innerHTML = '';

    q.options.forEach(opt => {
        const btn = document.createElement('button');
        btn.className = 'btn';
        btn.innerText = opt;
        btn.onclick = () => checkAnswer(opt, btn);
        container.appendChild(btn);
    });
}

function checkAnswer(selected, btn) {
    clearInterval(timerInterval);

    // מניעת קריסה אם הזמן נגמר (selected ו-btn יהיו null)
    const currentQuestion = questions[currentIdx];
    if (!currentQuestion) return;

    const correct = currentQuestion.answer;

    // בחירת כל הכפתורים במכולה הנוכחית
    const container = document.getElementById('options-container') || document.querySelector('.options-grid');
    const allBtns = container.querySelectorAll('.btn');

    // חסימת לחיצות נוספות
    allBtns.forEach(b => b.style.pointerEvents = 'none');

    if (selected === correct) {
        if (btn) btn.classList.add('correct');
        score++;
        const scoreDisplay = document.getElementById('score-display');
        if (scoreDisplay) scoreDisplay.innerText = `ניקוד: ${score} ✨`;
    } else {
        // אם המשתמש טעה או לא בחר - צובעים את שלו באדום (אם קיים) ואת הנכון בירוק
        if (btn) btn.classList.add('wrong');

        allBtns.forEach(b => {
            if (b.innerText === correct) {
                b.classList.add('correct');
            }
        });
    }

    // מעבר לשאלה הבאה או לסיום
    setTimeout(() => {
        currentIdx++;
        if (currentIdx < questions.length) {
            showQuestion();
        } else {
            console.log("Quiz ended, showing results...");
            showResults();
        }
    }, 1200);
}

function restartQuiz() {
    console.log("Restarting...");
    clearInterval(timerInterval);

    // איפוס משתנים
    currentIdx = 0;
    score = 0;
    timeLeft = 10;

    // איפוס UI
    const scoreDisplay = document.getElementById('score-display');
    if (scoreDisplay) scoreDisplay.innerText = `ניקוד: 0 ✨`;

    // שחרור חסימות לחיצה
    document.body.style.pointerEvents = 'auto';

    // חזרה למסך בחירת הקטגוריה או התחלה
    navigateTo('start-quiz-area');

    // ערבוב שאלות מחדש
    questions.sort(() => Math.random() - 0.5);
}

// ==========================================
// 5. טיימר ותוצאות
// ==========================================
// עדכון פונקציית הטיימר כדי למנוע קפיאה
function startTimer() {
    clearInterval(timerInterval);
    timeLeft = 10;
    updateTimerUI();
    endTime = Date.now() + 10000;

    timerInterval = setInterval(() => {
        const remaining = Math.max(0, (endTime - Date.now()) / 1000);
        timeLeft = remaining;
        updateTimerUI();

        if (remaining <= 0) {
            clearInterval(timerInterval);
            console.log("Time is up!");
            // קוראים ל-checkAnswer עם null כדי לסמן טעות ומעבר הלאה
            checkAnswer(null, null);
        }
    }, 50);
}

function updateTimerUI() {
    const timerText = document.getElementById('timer-text');
    if (timerText) timerText.innerText = Math.ceil(timeLeft);

    const stroke = document.getElementById('timer-stroke');
    if (stroke) {
        const container = document.querySelector('.container');
        const perimeter = (container.offsetWidth * 2) + (container.offsetHeight * 2);
        stroke.style.strokeDasharray = perimeter;
        stroke.style.strokeDashoffset = -(perimeter * (1 - timeLeft/10));
    }
}

async function showResults() {
    clearInterval(timerInterval);
    document.body.style.pointerEvents = 'auto';

    const scorePercentage = Math.round((score / questions.length) * 100);

    // 1. מעבר למסך והצגת סימן המתנה בשיא האישי
    navigateTo('result-screen');
    const pbElement = document.getElementById('personal-best-text');
    if (pbElement) {
        pbElement.innerText = "---"; // מציג קווים עד שהספירה תסתיים
        pbElement.style.opacity = "0.5"; // מראה "חלש" יותר בזמן המתנה
    }

    // 2. המתנה לסיום הספירה של הציון הנוכחי
    await animateCountUp('final-score-text', scorePercentage);

    // 3. שליחה לשרת וקבלת הנתונים
    try {
        const response = await fetch('/update_score', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ score: scorePercentage })
        });
        const data = await response.json();

        const currentPB = data.high_score || (scorePercentage > personalBest ? scorePercentage : personalBest);

        // 4. חשיפת השיא האישי במקום ה- "---"
        if (pbElement) {
            pbElement.innerText = `${currentPB}%`;
            pbElement.style.opacity = "1"; // החזרת בהירות מלאה
            pbElement.classList.add('pop-animation'); // הוספת אפקט קטן של קפיצה
        }

        // 5. קונפטי אם יש שיא חדש
        if (data.new_high_score || scorePercentage > personalBest) {
            triggerConfetti();
            personalBest = currentPB;
        }

    } catch (err) {
        console.error("Error:", err);
        if (pbElement) pbElement.innerText = `${scorePercentage}%`;
    }

    updateLeaderboardUI();
}

function animateCountUp(elementId, targetValue, duration = 1500) {
    return new Promise((resolve) => {
        const element = document.getElementById(elementId);
        if (!element) {
            resolve();
            return;
        }

        let startTime = null;

        function step(timestamp) {
            if (!startTime) startTime = timestamp;
            const progress = Math.min((timestamp - startTime) / duration, 1);

            const currentValue = Math.floor(progress * targetValue);
            element.innerText = `${currentValue}%`;

            if (progress < 1) {
                window.requestAnimationFrame(step);
            } else {
                element.innerText = `${targetValue}%`;
                resolve(); // סימון שהספירה הסתיימה
            }
        }
        window.requestAnimationFrame(step);
    });
}

// 3. הפונקציה שיוצרת את הפיצוץ
function triggerConfetti() {
    const duration = 3 * 1000; // 3 שניות של חגיגה
    const end = Date.now() + duration;

    (function frame() {
        // פיצוץ משמאל
        confetti({
            particleCount: 3,
            angle: 60,
            spread: 55,
            origin: { x: 0 },
            colors: ['#00f2ff', '#0072ff', '#ffffff']
        });
        // פיצוץ מימין
        confetti({
            particleCount: 3,
            angle: 120,
            spread: 55,
            origin: { x: 1 },
            colors: ['#00f2ff', '#0072ff', '#ffffff']
        });

        if (Date.now() < end) {
            requestAnimationFrame(frame);
        }
    }());
}
// פונקציית התחלה מחדש ישירה
function restartQuizDirectly() {
    currentIdx = 0;
    score = 0;
    questions.sort(() => Math.random() - 0.5); // ערבוב מחדש
    startQuiz(); // קריאה לפונקציה הקיימת שמתחילה את המשחק
}
// פונקציות עזר קטנות
function showAuthMessage(text, type) {
    const msg = document.getElementById('auth-message');
    msg.innerText = text;
    msg.className = `auth-msg ${type}`;
    msg.classList.remove('hidden');
}

function toggleAuthMode(mode) {
    const isReg = mode === 'register';
    document.getElementById('login-form').classList.toggle('hidden', isReg);
    document.getElementById('register-form').classList.toggle('hidden', !isReg);
    document.getElementById('tab-login').classList.toggle('active', !isReg);
    document.getElementById('tab-register').classList.toggle('active', isReg);
    document.getElementById('auth-action-btn').innerText = isReg ? 'צור חשבון' : 'התחבר';
}
// וידוא טעינה
console.log("Script loaded successfully!");

let questions = [];
let currentIdx = 0;
let score = 0;
let timerInterval;
let timeLeft = 10;
let endTime; // הוספת הגדרה גלובלית

// טעינת שאלות
async function loadQuestionsFromServer() {
    try {
        const response = await fetch('/get_questions');
        questions = await response.json();
        questions.sort(() => Math.random() - 0.5);
        console.log("Questions loaded and shuffled!");
    } catch (error) {
        console.error("Error loading questions:", error);
    }
}

loadQuestionsFromServer();

async function startQuiz() {
    if (questions.length === 0) await loadQuestionsFromServer();

    if (questions.length > 0) {
        // איפוס מונים למקרה שהתחלנו מחדש
        currentIdx = 0;
        score = 0;
        document.getElementById('score-display').innerText = `ניקוד: 0 ✨`;

        document.getElementById('home-screen').classList.add('hidden');
        document.getElementById('result-screen').classList.add('hidden'); // ליתר ביטחון
        document.getElementById('quiz-screen').classList.remove('hidden');
        showQuestion();
    } else {
        alert("שגיאה בטעינת השאלות.");
    }
}

function showQuestion() {
    startTimer();
    const q = questions[currentIdx];
    document.getElementById('question-text').innerText = q.question;
    document.getElementById('question-counter').innerText = `שאלה ${currentIdx + 1} מתוך ${questions.length}`;

    const progress = ((currentIdx + 1)/ questions.length) * 100;
    document.getElementById('progress-bar').style.width = progress + "%";

    const container = document.getElementById('options-container');
    container.innerHTML = '';

    q.options.forEach((opt) => {
        const btn = document.createElement('button');
        btn.className = 'btn btn-animate';
        btn.innerText = opt;
        btn.onclick = (e) => checkAnswer(opt, e.target);
        container.appendChild(btn);
    });
}

function checkAnswer(selected, btn) {
    clearInterval(timerInterval);
    const correct = questions[currentIdx].answer;
    const allBtns = document.querySelectorAll('.btn');

    allBtns.forEach(b => b.classList.add('disabled'));

    if (selected === correct) {
        btn.classList.add('correct');
        score++;
        document.getElementById('score-display').innerText = `ניקוד: ${score} ✨`;
    } else {
        btn.classList.add('wrong');
        allBtns.forEach(b => {
            if(b.innerText === correct) b.classList.add('correct');
        });
    }
    setTimeout(() => {
        currentIdx++;
        if (currentIdx < questions.length) {
            showQuestion();
        } else {
            showResults();
        }
    }, 1200);
}

function showResults() {
    clearInterval(timerInterval); // ביטחון כפול
    document.getElementById('quiz-screen').classList.add('hidden');
    document.getElementById('result-screen').classList.remove('hidden');
    document.getElementById('final-score-text').innerText = `${score}/${questions.length}`;
    document.getElementById('progress-bar').style.width = "100%";
}

//function restartQuiz() {
//    console.log("Restarting...");
//    currentIdx = 0;
//    score = 0;
//    questions.sort(() => Math.random() - 0.5); // ערבוב מחדש לסיבוב הבא
//
//    document.getElementById('result-screen').classList.add('hidden');
//    document.getElementById('home-screen').classList.remove('hidden');
//}
function restartQuiz() {
    console.log("כפתור נסה שוב נלחץ!"); // זה יופיע ב-Console (F12)
//    alert("הכפתור עובד!"); // זה יקפיץ הודעה על המסך

    currentIdx = 0;
    score = 0;

    // איפוס תצוגה
    document.getElementById('score-display').innerText = `ניקוד: 0 ✨`;

    // החלפת מסכים
    document.getElementById('result-screen').classList.add('hidden');
    document.getElementById('home-screen').classList.remove('hidden');
}
// לוגיקת טיימר
function startTimer() {
    clearInterval(timerInterval);
    const duration = 10 * 1000;
    endTime = Date.now() + duration;

    timerInterval = setInterval(() => {
        const now = Date.now();
        const remaining = endTime - now;

        if (remaining <= 0) {
            clearInterval(timerInterval);
            timeLeft = 0;
            updateTimerUI();
            timeIsUp();
        } else {
            timeLeft = remaining / 1000;
            updateTimerUI();
        }
    }, 50);
}

function updateTimerUI() {
    const stroke = document.getElementById('timer-stroke');
    const container = document.getElementById('main-container') || document.querySelector('.container');
    if (!container || !stroke) return;

    const w = container.offsetWidth;
    const h = container.offsetHeight;
    const perimeter = (w * 2) + (h * 2);

    stroke.style.strokeDasharray = perimeter;
    const percentage = Math.max(0, timeLeft / 10);
    const offset = perimeter * (1 - percentage);

    stroke.style.strokeDashoffset = offset;
    document.getElementById('timer-text').innerText = Math.ceil(timeLeft);
}

function timeIsUp() {
    clearInterval(timerInterval);
    const allBtns = document.querySelectorAll('.options-grid .btn');
    allBtns.forEach(btn => {
        btn.classList.add('disabled');
        if (btn.innerText === questions[currentIdx].answer) {
            btn.classList.add('correct');
        }
    });

    setTimeout(() => {
        currentIdx++;
        if (currentIdx < questions.length) {
            showQuestion();
        } else {
            showResults();
        }
    }, 1500);
}
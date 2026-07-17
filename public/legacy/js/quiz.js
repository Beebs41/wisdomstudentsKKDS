// js/quiz.js
let currentUser = null;
let currentQuestions = [];
let currentQIndex = 0;
let quizTimer;
let timeLeft = 0;
let sessionScore = 0;
let revealAnswersMode = false;
let currentQuizId = "";

window.addEventListener('DOMContentLoaded', () => {
    const savedUser = sessionStorage.getItem('quizUser');
    if(savedUser) {
        currentUser = JSON.parse(savedUser);
        loadDashboard();
    }
});

function toggleAuthMode(mode) {
    document.getElementById('login-form').classList.toggle('hidden', mode !== 'login');
    document.getElementById('register-form').classList.toggle('hidden', mode !== 'register');
}

function handleAuth(event, mode) {
    event.preventDefault();
    const btn = event.target.querySelector('button');
    const origTxt = btn.innerText;
    btn.innerText = "Processing..."; btn.disabled = true;

    let payload = { action: mode === 'login' ? 'quizLogin' : 'quizRegister' };
    
    if (mode === 'login') {
        payload.phone = document.getElementById('log-phone').value;
        payload.pin = document.getElementById('log-pin').value;
    } else {
        payload.fullName = document.getElementById('reg-name').value;
        payload.phone = document.getElementById('reg-phone').value;
        payload.pin = document.getElementById('reg-pin').value;
        payload.category = document.getElementById('reg-category').value;
    }

    fetch(GOOGLE_SCRIPT_URL, { method: 'POST', body: JSON.stringify(payload) })
    .then(r => r.json()).then(data => {
        btn.innerText = origTxt; btn.disabled = false;
        if(data.result === 'success') {
            currentUser = mode === 'login' ? data.user : { userId: data.userId, name: data.name, phone: payload.phone, category: data.category, totalScore: data.score, avatar: data.avatar };
            sessionStorage.setItem('quizUser', JSON.stringify(currentUser));
            loadDashboard();
        } else {
            alert(data.message);
        }
    }).catch(e => { btn.innerText = origTxt; btn.disabled = false; alert("Network Error"); });
}

function logOut() {
    sessionStorage.removeItem('quizUser');
    currentUser = null;
    document.getElementById('dash-view').classList.add('hidden');
    document.getElementById('quiz-view').classList.add('hidden');
    document.getElementById('auth-view').classList.remove('hidden');
}

function loadDashboard() {
    document.getElementById('auth-view').classList.add('hidden');
    document.getElementById('quiz-view').classList.add('hidden');
    document.getElementById('dash-view').classList.remove('hidden');
    
    document.getElementById('prof-name').innerText = currentUser.name;
    document.getElementById('prof-cat').innerText = currentUser.category;
    document.getElementById('prof-score').innerText = currentUser.totalScore;
    document.getElementById('prof-avatar').innerText = currentUser.avatar || "🧑‍🎓";

    fetch(GOOGLE_SCRIPT_URL, { method: 'POST', body: JSON.stringify({ action: "initDashboard", userId: currentUser.userId, phone: currentUser.phone, category: currentUser.category }) })
    .then(r => r.json()).then(data => {
        if(data.result === "success") {
            renderQuizzes(data.activeQuizzes);
            renderLeaderboard(data.leaderboard);
        }
    });
}

function renderQuizzes(quizzes) {
    const grid = document.getElementById('active-quizzes-grid');
    grid.innerHTML = "";
    if(quizzes.length === 0) {
        grid.innerHTML = "<p style='grid-column: 1/-1; text-align:center; color:#718096;'>No active challenges for your category right now.</p>";
        return;
    }
    quizzes.forEach(q => {
        let btnHtml = q.isCompleted 
            ? `<button class="primary-btn" disabled style="background:#edf2f7; color:#a0aec0;">Completed (Score: ${q.score})</button>`
            : `<button class="primary-btn" onclick="startQuiz('${q.quizId}')">Start Challenge</button>`;
        grid.innerHTML += `<div class="challenge-card"><h4>${q.title}</h4><p>${q.banner}</p>${btnHtml}</div>`;
    });
}

function renderLeaderboard(board) {
    const lb = document.getElementById('leaderboard-list');
    lb.innerHTML = "";
    board.forEach((user, index) => {
        lb.innerHTML += `
            <div class="lb-row rank-${index + 1}">
                <div class="lb-rank">#${index + 1}</div>
                <div style="font-size:20px;">${user.avatar || "🧑‍🎓"}</div>
                <div style="font-weight:700;">${user.name}</div>
                <div class="lb-score">${user.score} pts</div>
            </div>`;
    });
}

function startQuiz(quizId) {
    currentQuizId = quizId;
    document.getElementById('dash-view').classList.add('hidden');
    document.getElementById('quiz-view').classList.remove('hidden');
    document.getElementById('q-engine').innerHTML = "<h3 style='text-align:center;'>Loading Questions...</h3>";

    fetch(GOOGLE_SCRIPT_URL, { method: 'POST', body: JSON.stringify({ action: "fetchQuestions", quizId: quizId }) })
    .then(r => r.json()).then(data => {
        if(data.result === "success") {
            currentQuestions = data.questions;
            revealAnswersMode = data.revealAnswers;
            currentQIndex = 0;
            sessionScore = 0;
            renderQuestion();
        } else {
            alert("Error loading quiz.");
            loadDashboard();
        }
    });
}

function renderQuestion() {
    if (currentQIndex >= currentQuestions.length) return finishQuiz();
    
    let q = currentQuestions[currentQIndex];
    timeLeft = q.timer || 15;
    
    let html = `
        <div class="timer-bar"><div class="timer-fill" id="t-fill"></div></div>
        <div class="q-text">Q${currentQIndex + 1}. ${q.question}</div>
        <div class="options-grid" id="opt-grid">
            <button class="opt-btn" onclick="selectOption('A', this)">A. ${q.optA}</button>
            <button class="opt-btn" onclick="selectOption('B', this)">B. ${q.optB}</button>
            <button class="opt-btn" onclick="selectOption('C', this)">C. ${q.optC}</button>
            <button class="opt-btn" onclick="selectOption('D', this)">D. ${q.optD}</button>
        </div>
    `;
    document.getElementById('q-engine').innerHTML = html;
    startTimer();
}

function startTimer() {
    clearInterval(quizTimer);
    let fill = document.getElementById('t-fill');
    let totalTime = timeLeft;
    
    quizTimer = setInterval(() => {
        timeLeft--;
        let pct = (timeLeft / totalTime) * 100;
        fill.style.width = pct + "%";
        if(pct < 30) fill.classList.add('warning');
        
        if(timeLeft <= 0) {
            clearInterval(quizTimer);
            if(revealAnswersMode) showAnswerReveal(null);
            else setTimeout(() => { currentQIndex++; renderQuestion(); }, 1000);
        }
    }, 1000);
}

function selectOption(choice, btn) {
    clearInterval(quizTimer);
    let q = currentQuestions[currentQIndex];
    let isCorrect = choice === q.correct;
    
    if (isCorrect) sessionScore += parseInt(q.points || 10);

    let btns = document.getElementById('opt-grid').querySelectorAll('.opt-btn');
    btns.forEach(b => b.disabled = true);
    btn.classList.add('selected');

    if(revealAnswersMode) showAnswerReveal(choice, q.correct, btns);
    else setTimeout(() => { currentQIndex++; renderQuestion(); }, 800);
}

function showAnswerReveal(userChoice, correctChoice, btns) {
    if(btns) {
        btns.forEach(b => {
            if(b.innerText.startsWith(correctChoice)) b.classList.add('correct');
            else if (userChoice && b.innerText.startsWith(userChoice) && userChoice !== correctChoice) b.classList.add('wrong');
        });
    }
    setTimeout(() => { currentQIndex++; renderQuestion(); }, 2000);
}

function finishQuiz() {
    document.getElementById('q-engine').innerHTML = `
        <h2>Challenge Complete! 🎉</h2>
        <p style="font-size:18px; margin: 20px 0;">You earned <strong>${sessionScore}</strong> points!</p>
        <button class="primary-btn" onclick="submitFinalScore()">Save Score & Return</button>
    `;
}

function submitFinalScore() {
    fetch(GOOGLE_SCRIPT_URL, { method: 'POST', body: JSON.stringify({ action: "submitQuiz", userId: currentUser.userId, phone: currentUser.phone, quizId: currentQuizId, scoreEarned: sessionScore }) })
    .then(r => r.json()).then(data => {
        if(data.result === "success") {
            currentUser.totalScore = data.newTotalScore;
            sessionStorage.setItem('quizUser', JSON.stringify(currentUser));
            loadDashboard();
        }
    });
}
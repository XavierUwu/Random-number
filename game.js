/* ═══════════════════════════════════════════
   GAME LOGIC — Random Number
   ═══════════════════════════════════════════ */

// ── CONFIG & STATE ──
const MODES = {
    easy: { max: 50, attempts: 10, time: 60, mult: 1, label: 'EASY', id: 'easy' },
    medium: { max: 100, attempts: 7, time: 45, mult: 2, label: 'MEDIUM', id: 'medium' },
    hard: { max: 500, attempts: 5, time: 30, mult: 5, label: 'HARD', id: 'hard' },
    insane: { max: 1000, attempts: 3, time: 15, mult: 10, label: 'INSANE', id: 'insane' }
};

let gameState = {
    mode: null,
    secretNum: 0,
    attemptsLeft: 0,
    guesses: [],
    timeLeft: 0,
    timerInt: null,
    isPlaying: false
};

// ── DOM ELEMENTS ──
// Screens
const screenDiff = document.getElementById('screenDifficulty');
const screenGame = document.getElementById('screenGame');
const screenRes = document.getElementById('screenResult');

// Game UI
const statMode = document.getElementById('statMode');
const statRange = document.getElementById('statRange');
const statAttempts = document.getElementById('statAttempts');
const statTimer = document.getElementById('statTimer');
const timerBar = document.getElementById('timerBar');
const ringText = document.getElementById('ringText');
const feedback = document.getElementById('feedback');
const guessForm = document.getElementById('guessForm');
const guessInput = document.getElementById('guessInput');
const guessHistory = document.getElementById('guessHistory');

// Result UI
const resIcon = document.getElementById('resultIcon');
const resTitle = document.getElementById('resultTitle');
const resSub = document.getElementById('resultSub');
const resNum = document.getElementById('resultNumber');
const resGuesses = document.getElementById('resultGuesses');
const resTime = document.getElementById('resultTime');
const resScore = document.getElementById('resultScore');
const btnPlayAgain = document.getElementById('btnPlayAgain');
const btnChangeDiff = document.getElementById('btnChangeDiff');

// Leaderboard UI
const modal = document.getElementById('modalOverlay');
const btnLeaderboard = document.getElementById('btnLeaderboard');
const btnCloseModal = document.getElementById('btnCloseModal');
const lbTabs = document.querySelectorAll('.modal-tab');
const lbBody = document.getElementById('leaderboardBody');

// ── INITIALIZATION ──
document.querySelectorAll('.diff-card').forEach(card => {
    card.addEventListener('click', () => {
        const modeId = card.getAttribute('data-mode');
        startGame(modeId);
    });
});

guessForm.addEventListener('submit', (e) => {
    e.preventDefault();
    handleGuess();
});

btnPlayAgain.addEventListener('click', () => startGame(gameState.mode.id));
btnChangeDiff.addEventListener('click', showDifficultyScreen);

btnLeaderboard.addEventListener('click', () => openLeaderboard());
btnCloseModal.addEventListener('click', closeLeaderboard);
lbTabs.forEach(tab => {
    tab.addEventListener('click', (e) => {
        lbTabs.forEach(t => t.classList.remove('modal-tab--active'));
        e.target.classList.add('modal-tab--active');
        renderLeaderboard(e.target.getAttribute('data-tab'));
    });
});

// Close modal on outside click
modal.addEventListener('click', (e) => {
    if (e.target === modal) closeLeaderboard();
});

// ── GAME FLOW ──
function showScreen(screen) {
    [screenDiff, screenGame, screenRes].forEach(s => s.classList.remove('screen--active'));
    screen.classList.add('screen--active');
}

function showDifficultyScreen() {
    stopTimer();
    showScreen(screenDiff);
}

function startGame(modeId) {
    const mode = MODES[modeId];
    
    // Reset state
    gameState = {
        mode: mode,
        secretNum: Math.floor(Math.random() * mode.max) + 1,
        attemptsLeft: mode.attempts,
        guesses: [],
        timeLeft: mode.time,
        timerInt: null,
        isPlaying: true
    };

    // Update UI
    statMode.textContent = mode.label;
    statRange.textContent = `1–${mode.max}`;
    statAttempts.textContent = mode.attempts;
    statTimer.textContent = mode.time;
    statTimer.parentElement.classList.remove('danger');
    timerBar.style.width = '100%';
    timerBar.classList.remove('danger');
    ringText.textContent = '?';
    guessHistory.innerHTML = '';
    guessInput.value = '';
    guessInput.disabled = false;
    document.getElementById('guessBtn').disabled = false;
    
    setFeedback('Guess a number to begin...', '');

    showScreen(screenGame);
    guessInput.focus();
    startTimer();
}

function handleGuess() {
    if (!gameState.isPlaying) return;

    const val = parseInt(guessInput.value);
    guessInput.value = '';
    guessInput.focus();

    // Validate
    if (isNaN(val) || val < 1 || val > gameState.mode.max) {
        setFeedback(`Please enter a number between 1 and ${gameState.mode.max}.`, '');
        shakeFeedback();
        return;
    }

    if (gameState.guesses.includes(val)) {
        setFeedback(`You already guessed ${val}. Try something else.`, '');
        shakeFeedback();
        return;
    }

    // Process guess
    gameState.guesses.push(val);
    gameState.attemptsLeft--;
    statAttempts.textContent = gameState.attemptsLeft;

    addHistoryChip(val);

    if (val === gameState.secretNum) {
        endGame(true);
    } else if (gameState.attemptsLeft === 0) {
        endGame(false, 'out_of_attempts');
    } else {
        const isHigher = gameState.secretNum > val;
        setFeedback(`${val} is too ${isHigher ? 'LOW' : 'HIGH'}.`, isHigher ? 'higher' : 'lower');
        ringText.textContent = isHigher ? '↑' : '↓';
    }
}

function setFeedback(msg, className) {
    feedback.innerHTML = `<span class="feedback-text ${className}">${msg}</span>`;
}

function shakeFeedback() {
    feedback.classList.remove('feedback-shake');
    void feedback.offsetWidth; // trigger reflow
    feedback.classList.add('feedback-shake');
}

function addHistoryChip(val) {
    const isHigher = gameState.secretNum > val;
    const chip = document.createElement('span');
    chip.className = `guess-chip ${isHigher ? 'high' : 'low'}`;
    chip.textContent = `${val} ${isHigher ? '↑' : '↓'}`;
    guessHistory.appendChild(chip);
}

// ── TIMER LOGIC ──
function startTimer() {
    stopTimer();
    const totalTime = gameState.mode.time;
    
    gameState.timerInt = setInterval(() => {
        gameState.timeLeft -= 0.1; // update every 100ms for smooth bar
        
        const pct = Math.max(0, (gameState.timeLeft / totalTime) * 100);
        timerBar.style.width = `${pct}%`;
        statTimer.textContent = Math.ceil(gameState.timeLeft);

        if (gameState.timeLeft <= 10 && !timerBar.classList.contains('danger')) {
            timerBar.classList.add('danger');
            statTimer.parentElement.classList.add('danger');
        }

        if (gameState.timeLeft <= 0) {
            endGame(false, 'timeout');
        }
    }, 100);
}

function stopTimer() {
    if (gameState.timerInt) {
        clearInterval(gameState.timerInt);
        gameState.timerInt = null;
    }
}

// ── END GAME ──
function endGame(isWin, reason = '') {
    gameState.isPlaying = false;
    stopTimer();
    guessInput.disabled = true;
    document.getElementById('guessBtn').disabled = true;
    
    ringText.textContent = gameState.secretNum;
    
    setTimeout(() => {
        showResultScreen(isWin, reason);
    }, 800);
}

function showResultScreen(isWin, reason) {
    resNum.textContent = gameState.secretNum;
    resGuesses.textContent = gameState.guesses.length;
    
    const timeSpent = (gameState.mode.time - Math.max(0, gameState.timeLeft)).toFixed(1);
    resTime.textContent = `${timeSpent}s`;

    if (isWin) {
        resIcon.textContent = '🎉';
        resTitle.textContent = 'YOU WIN!';
        resTitle.style.color = 'var(--accent)';
        resSub.innerHTML = `You cracked the code. The number was <strong style="color:var(--accent)">${gameState.secretNum}</strong>.`;
        
        const score = calculateScore(timeSpent);
        resScore.textContent = score;
        saveScore(score, timeSpent);
    } else {
        resIcon.textContent = reason === 'timeout' ? '⏱️' : '💀';
        resTitle.textContent = reason === 'timeout' ? 'TIME UP!' : 'GAME OVER';
        resTitle.style.color = 'var(--accent2)';
        resSub.innerHTML = `You failed. The number was <strong style="color:var(--accent2)">${gameState.secretNum}</strong>.`;
        resScore.textContent = '0';
    }

    showScreen(screenRes);
}

function calculateScore(timeSpent) {
    // Base score based on remaining attempts and time
    const attemptsScore = gameState.attemptsLeft * 100;
    const timeScore = Math.floor(gameState.timeLeft) * 10;
    const base = attemptsScore + timeScore + 500; // 500 flat for winning
    
    return base * gameState.mode.mult;
}

// ── LEADERBOARD (Local Storage) ──
function getScores() {
    const scores = localStorage.getItem('randomNumberScores');
    return scores ? JSON.parse(scores) : { easy: [], medium: [], hard: [], insane: [] };
}

function saveScore(score, time) {
    const scores = getScores();
    scores[gameState.mode.id].push({
        score,
        time,
        guesses: gameState.guesses.length,
        date: new Date().toLocaleDateString()
    });
    
    // Sort descending by score, keep top 10
    scores[gameState.mode.id].sort((a, b) => b.score - a.score);
    scores[gameState.mode.id] = scores[gameState.mode.id].slice(0, 10);
    
    localStorage.setItem('randomNumberScores', JSON.stringify(scores));
}

function openLeaderboard() {
    modal.classList.add('active');
    // Active current mode tab if available, else easy
    const currentMode = gameState.mode ? gameState.mode.id : 'easy';
    lbTabs.forEach(t => {
        if (t.getAttribute('data-tab') === currentMode) {
            t.classList.add('modal-tab--active');
        } else {
            t.classList.remove('modal-tab--active');
        }
    });
    renderLeaderboard(currentMode);
}

function closeLeaderboard() {
    modal.classList.remove('active');
}

function renderLeaderboard(modeId) {
    const scores = getScores()[modeId];
    
    if (!scores || scores.length === 0) {
        lbBody.innerHTML = '<p class="leaderboard-empty">No scores yet. Play a round!</p>';
        return;
    }
    
    lbBody.innerHTML = scores.map((s, i) => `
        <div class="lb-row">
            <div class="lb-rank">#${i + 1}</div>
            <div class="lb-details">
                ${s.guesses} guesses &nbsp;·&nbsp; ${s.time}s &nbsp;·&nbsp; ${s.date}
            </div>
            <div class="lb-score">${s.score}</div>
        </div>
    `).join('');
}

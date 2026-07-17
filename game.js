// client/game.js

const socket = io();

const urlParams = new URLSearchParams(window.location.search);
const roomId = urlParams.get('room');
const nickname = sessionStorage.getItem('nickname') || 'Player';

// DOM Elements
const scoreBoard = document.getElementById('score-board');
const questionDisplay = document.getElementById('question');
const answerInput = document.getElementById('answer-input');
const startButton = document.getElementById('start-btn');
const endScreen = document.getElementById('end-screen');
const endMessage = document.getElementById('end-message');
const timerDisplay = document.getElementById('timer-display'); // Make sure this exists in game.html!

let currentAnswer = null;

if (roomId) {
    socket.emit('joinRoom', { roomId, nickname });
} else {
    alert("No room ID found! Returning to main menu.");
    window.location.href = 'menu.html';
}

socket.on('roomUpdate', (players) => {
    updateScoreboardDisplay(players);
    if (Object.keys(players).length >= 1 && startButton) {
        startButton.disabled = false;
        startButton.innerText = "Start Match!";
    }
});

socket.on('scoreUpdate', (players) => {
    updateScoreboardDisplay(players);
});

// Real-time server timer synchronization
socket.on('timerUpdate', (timeLeft) => {
    if (timerDisplay) {
        timerDisplay.innerText = `Time Remaining: ${timeLeft}s`;
    }
});

function updateScoreboardDisplay(players) {
    scoreBoard.innerHTML = ''; 
    Object.values(players).forEach(player => {
        const playerRow = document.createElement('div');
        playerRow.className = 'player-score-row';
        playerRow.innerHTML = `<strong>${player.nickname}</strong>: ${player.score} pts`;
        scoreBoard.appendChild(playerRow);
    });
}

if (startButton) {
    startButton.addEventListener('click', () => {
        socket.emit('startGame', roomId);
    });
}

socket.on('gameStarted', () => {
    if (startButton) startButton.style.display = 'none';
    endScreen.style.display = 'none';
    answerInput.disabled = false;
    answerInput.value = '';
    answerInput.focus();
    generateNextQuestion();
});

function generateNextQuestion() {
    const num1 = Math.floor(Math.random() * 12) + 1;
    const num2 = Math.floor(Math.random() * 12) + 1;
    const operators = ['+', '-', '*'];
    const op = operators[Math.floor(Math.random() * operators.length)];

    questionDisplay.innerText = `${num1} ${op} ${num2} = ?`;
    
    if (op === '+') currentAnswer = num1 + num2;
    if (op === '-') currentAnswer = num1 - num2;
    if (op === '*') currentAnswer = num1 * num2;
}

answerInput.addEventListener('input', () => {
    const userAnswer = parseInt(answerInput.value, 10);
    
    if (userAnswer === currentAnswer) {
        answerInput.value = '';
        generateNextQuestion();
        socket.emit('submitAnswer', { roomId, isCorrect: true });
    }
});

// Global game termination when the server countdown hits 0
socket.on('matchOver', (data) => {
    answerInput.disabled = true;
    answerInput.value = '';
    questionDisplay.innerText = "Time's Up!";
    if (timerDisplay) timerDisplay.innerText = "Time Remaining: 0s";

    endScreen.style.display = 'block';
    
    if (data.winnerId === 'tie') {
        endMessage.innerHTML = `<h2 style="color: #ffcc00;">🤝 IT'S A TIE!</h2><p>Both players finished with identical scores!</p>`;
    } else if (socket.id === data.winnerId) {
        endMessage.innerHTML = `<h2 style="color: #4BB543;">🏆 VICTORY!</h2><p>You scored the highest points before the clock ran out!</p>`;
    } else {
        endMessage.innerHTML = `<h2 style="color: #ff3333;">❌ DEFEAT!</h2><p>${data.winnerName} beat your final score.</p>`;
    }
});

socket.on('opponentLeft', () => {
    alert("Your opponent left the match!");
    window.location.href = 'menu.html';
});
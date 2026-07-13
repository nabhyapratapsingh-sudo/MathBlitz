// client/game.js

// Connect to the live Socket.io server
const socket = io();

// Grab room ID from the URL parameters (e.g., ?room=ABCDEF)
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

let currentAnswer = null;

// 1. INITIALIZE CONNECTION & JOIN LOBBY
if (roomId) {
    socket.emit('joinRoom', { roomId, nickname });
} else {
    alert("No room ID found! Returning to main menu.");
    window.location.href = 'menu.html';
}

// 2. LISTEN FOR LOBBY UPDATES (Player joins/leaves before game starts)
socket.on('roomUpdate', (players) => {
    updateScoreboardDisplay(players);

    // If there are 2 players, allow the host to start the game
    if (Object.keys(players).length === 2 && startButton) {
        startButton.disabled = false;
        startButton.innerText = "Start Match!";
    }
});

// 2.5 LISTEN FOR REAL-TIME SCORE UPDATES DURING THE MATCH (The Crucial Fix!)
socket.on('scoreUpdate', (players) => {
    updateScoreboardDisplay(players);
});

// Helper function to keep scoreboard perfectly matching the server data
function updateScoreboardDisplay(players) {
    scoreBoard.innerHTML = ''; 
    Object.values(players).forEach(player => {
        const playerRow = document.createElement('div');
        playerRow.className = 'player-score-row';
        playerRow.innerHTML = `<strong>${player.nickname}</strong>: ${player.score} pts`;
        scoreBoard.appendChild(playerRow);
    });
}

// 3. START GAME TRIGGER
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

// 4. GAMEPLAY MECHANICS (Local Question Generation)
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

// Listen to player typing answers
answerInput.addEventListener('input', () => {
    const userAnswer = parseInt(answerInput.value, 10);
    
    if (userAnswer === currentAnswer) {
        answerInput.value = '';
        generateNextQuestion();
        
        // Notify the server immediately that this player scored a point
        socket.emit('submitAnswer', { roomId, isCorrect: true });
    }
});

// 5. SERVER-CONTROLLED MATCH OVER ENGINE
socket.on('matchOver', (data) => {
    // Lock inputs immediately on both screens
    answerInput.disabled = true;
    answerInput.value = '';
    questionDisplay.innerText = "Game Over!";

    // Display custom winning/losing interface
    endScreen.style.display = 'block';
    
    if (socket.id === data.winnerId) {
        endMessage.innerHTML = `<h2 style="color: #4BB543;">🏆 VICTORY!</h2><p>You hit 100 points first!</p>`;
    } else {
        endMessage.innerHTML = `<h2 style="color: #ff3333;">❌ DEFEAT!</h2><p>${data.winnerName} reached 100 points before you.</p>`;
    }
});

// Handle sudden opponent exits
socket.on('opponentLeft', () => {
    alert("Your opponent disconnected from the match!");
    window.location.href = 'menu.html';
});
document.addEventListener("DOMContentLoaded", () => {
    const mode = localStorage.getItem("blitz_selected_mode") || "easy";
    const username = localStorage.getItem("blitz_username") || "Guest";
    
    const urlParams = new URLSearchParams(window.location.search);
    const gameType = urlParams.get("type") || "solo";

    const searchScreen = document.getElementById("search-screen");
    const searchModeText = document.getElementById("search-mode-text");
    const diffLabel = document.getElementById("difficulty-label");
    const equationDisplay = document.getElementById("equation-display");
    const answerField = document.getElementById("answer-field");
    const scoreVal = document.getElementById("game-score");
    const timerVal = document.getElementById("game-timer");
    const opponentBanner = document.getElementById("opponent-banner");
    const opponentNameTxt = document.getElementById("opponent-name");
    const opponentScoreTxt = document.getElementById("opponent-score");

    let currentScore = 0;
    let questionsList = [];
    let currentIndex = 0;
    let timerInterval = null;
    let timeRemaining = 180; 
    let currentRoomId = null;
    let socket = null;

    if (diffLabel) {
        diffLabel.textContent = `${mode} mode`;
    }

    // --- CASE 1: PUBLIC MATCHMAKING ---
    if (gameType === "matchmaking") {
        if (searchScreen) {
            searchScreen.classList.remove("hidden");
            searchModeText.textContent = mode.toUpperCase();
        }
        
        socket = io(); // Automatically target our current host domain
        socket.emit("joinMatchmaking", { username, mode });

        socket.on("matchFound", (roomData) => {
            if (searchScreen) searchScreen.classList.add("hidden");
            if (opponentBanner) opponentBanner.classList.remove("hidden");
            
            currentRoomId = roomData.id;
            questionsList = roomData.questions;
            
            const opponent = roomData.players.find(p => p.id !== socket.id);
            if (opponent && opponentNameTxt) opponentNameTxt.textContent = opponent.name;

            startGameLoop();
        });

        socket.on("opponentScoreUpdated", ({ score }) => {
            if (opponentScoreTxt) opponentScoreTxt.textContent = `${score} pts`;
        });

    // --- CASE 2: PRIVATE FRIEND LOBBY ---
    } else if (gameType === "friend") {
        if (searchScreen) searchScreen.classList.add("hidden");
        if (opponentBanner) opponentBanner.classList.remove("hidden");
        
        const customRoomData = JSON.parse(localStorage.getItem("blitz_current_room"));
        if (customRoomData) {
            currentRoomId = customRoomData.id;
            questionsList = customRoomData.questions;
            
            socket = io(); // Automatically target our current host domain
            socket.emit("joinFriendRoomOnServer", { roomId: currentRoomId, username });

            const opponent = customRoomData.players.find(p => p.name !== username);
            if (opponent && opponentNameTxt) {
                opponentNameTxt.textContent = opponent.name;
            } else if (opponentNameTxt) {
                opponentNameTxt.textContent = "Opponent";
            }
            
            socket.on("opponentScoreUpdated", ({ score }) => {
                if (opponentScoreTxt) opponentScoreTxt.textContent = `${score} pts`;
            });

            socket.on("gameEndedByHost", () => {
                endMatch();
            });

            startGameLoop();
        } else {
            window.location.href = "menu.html";
        }
    } else {
        questionsList = generateLocalQuestions(mode);
        startGameLoop();
    }

    function startGameLoop() {
        if (!questionsList || questionsList.length === 0) {
            questionsList = generateLocalQuestions(mode);
        }
        
        showQuestion();
        startTimer();
        
        // Clean event listener re-binding guard
        const newAnswerField = answerField.cloneNode(true);
        answerField.parentNode.replaceChild(newAnswerField, answerField);
        
        newAnswerField.addEventListener("input", () => {
            const playerAnswer = parseInt(newAnswerField.value.trim());
            const correctAns = questionsList[currentIndex]?.answer;
            
            if (playerAnswer === correctAns) {
                currentScore += 2; 
                if (scoreVal) scoreVal.textContent = currentScore;
                
                if ((gameType === "matchmaking" || gameType === "friend") && currentRoomId) {
                    socket.emit("updateScore", { roomId: currentRoomId, currentScore });
                }
                
                currentIndex++;
                showQuestion();
            }
        });
    }

    function showQuestion() {
        const field = document.getElementById("answer-field");
        const display = document.getElementById("equation-display");
        
        if (currentIndex >= questionsList.length) {
            endMatch();
            return;
        }
        if (display) {
            display.textContent = `${questionsList[currentIndex].text} = ?`;
        }
        if (field) {
            field.value = "";
            field.focus();
        }
    }

    function startTimer() {
        if (timerInterval) clearInterval(timerInterval);
        
        timerInterval = setInterval(() => {
            timeRemaining--;
            let mins = Math.floor(timeRemaining / 60);
            let secs = timeRemaining % 60;
            const timerDisplay = document.getElementById("game-timer");
            
            if (timerDisplay) {
                timerDisplay.textContent = `${mins}:${secs < 10 ? '0' : ''}${secs}`;
            }

            if (timeRemaining <= 0) {
                endMatch();
            }
        }, 1000);
    }

    function endMatch() {
        clearInterval(timerInterval);
        localStorage.setItem("blitz_final_score", currentScore);
        
        const currentOppScore = document.getElementById("opponent-score");
        const oppScoreStr = currentOppScore ? currentOppScore.textContent : "0";
        localStorage.setItem("blitz_opponent_final_score", parseInt(oppScoreStr) || 0);

        if (socket) {
            socket.disconnect();
        }
        window.location.href = "results.html";
    }

    function generateLocalQuestions(selectedMode) {
        let maxRange = selectedMode === "hard" ? 100 : selectedMode === "medium" ? 50 : 20;
        let arr = [];
        for (let i = 0; i < 50; i++) {
            let n1 = Math.floor(Math.random() * maxRange) + 1;
            let n2 = Math.floor(Math.random() * maxRange) + 1;
            
            if (selectedMode === "hard" && Math.random() > 0.5) {
                let textStr = `${n1} * ${Math.floor(Math.random() * 9) + 2}`;
                arr.push({ text: textStr, answer: eval(textStr) });
            } else if (selectedMode === "medium" && Math.random() > 0.5) {
                let high = Math.max(n1, n2);
                let low = Math.min(n1, n2);
                arr.push({ text: `${high} - ${low}`, answer: high - low });
            } else {
                arr.push({ text: `${n1} + ${n2}`, answer: n1 + n2 });
            }
        }
        return arr;
    }

    document.getElementById("btn-cancel-search")?.addEventListener("click", () => {
        if (socket) socket.disconnect();
        window.location.href = "menu.html";
    });
});
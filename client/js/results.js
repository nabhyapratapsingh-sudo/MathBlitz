document.addEventListener("DOMContentLoaded", () => {
    // 1. Gather scores recorded by game.js
    const myFinalScore = parseInt(localStorage.getItem("blitz_final_score")) || 0;
    const opponentFinalScore = parseInt(localStorage.getItem("blitz_opponent_final_score")) || 0;
    const myUsername = localStorage.getItem("blitz_username") || "You";
    
    const bannerTitle = document.getElementById("result-banner-title");
    const myScoreDisplay = document.getElementById("player-score-display");
    const oppScoreDisplay = document.getElementById("opponent-score-display");
    const myNameDisplay = document.getElementById("player-name-display");
    const btnHome = document.getElementById("btn-return-home");

    // 2. Hydrate dynamic content values securely
    if (myNameDisplay) myNameDisplay.textContent = myUsername;
    if (myScoreDisplay) myScoreDisplay.textContent = myFinalScore;
    if (oppScoreDisplay) oppScoreDisplay.textContent = opponentFinalScore;

    // 3. Determine and announce victory state
    if (bannerTitle) {
        if (myFinalScore > opponentFinalScore) {
            bannerTitle.textContent = "YOU WON! 🏆";
            bannerTitle.style.color = "var(--neon-green)";
        } else if (myFinalScore < opponentFinalScore) {
            bannerTitle.textContent = "YOU LOST 😤";
            bannerTitle.style.color = "var(--hard-color)";
        } else {
            bannerTitle.textContent = "IT'S A TIE! 🤝";
            bannerTitle.style.color = "var(--medium-color)";
        }
    }

    // 4. Return to home dashboard navigation hook
    if (btnHome) {
        btnHome.addEventListener("click", () => {
            window.location.href = "menu.html";
        });
    }
});
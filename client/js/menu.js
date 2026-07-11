document.addEventListener("DOMContentLoaded", () => {
    // 1. Display the player's name from localStorage
    const savedName = localStorage.getItem("blitz_username") || "Guest";
    const displayNameElem = document.getElementById("display-name");
    if (displayNameElem) {
        displayNameElem.textContent = savedName;
    }

    let selectedMode = "easy"; // Default fallback

    // 2. Handle Mode Card Selection
    const modeCards = document.querySelectorAll(".mode-card");
    
    // Highlight the default selected mode (Easy) visually
    document.querySelector('[data-mode="easy"]').style.borderColor = "#00ff87";

    modeCards.forEach(card => {
        card.addEventListener("click", () => {
            // Reset borders on all cards
            modeCards.forEach(c => c.style.borderColor = "transparent");
            
            // Highlight the selected card
            card.style.borderColor = "#00ff87";
            
            // Save the chosen mode string ("easy", "medium", or "hard")
            selectedMode = card.getAttribute("data-mode");
            localStorage.setItem("blitz_selected_mode", selectedMode);
        });
    });

    // 3. Action Cards Redirection
    const btnSolo = document.getElementById("action-solo");
    const btnFriends = document.getElementById("action-friends");
    const btnMatchmaking = document.getElementById("action-matchmaking");

    // Save default mode just in case they don't click anything
    localStorage.setItem("blitz_selected_mode", selectedMode);

    if (btnSolo) {
        btnSolo.addEventListener("click", () => {
            // Redirect to solo local game layout
            window.location.href = "game.html?type=solo";
        });
    }

    if (btnFriends) {
        btnFriends.addEventListener("click", () => {
            // Redirect to host/lobby screen layout
            window.location.href = "multiplayer.html";
        });
    }

    if (btnMatchmaking) {
        btnMatchmaking.addEventListener("click", () => {
            // Redirect to active matchmaking matchmaking screen
            window.location.href = "game.html?type=matchmaking";
        });
    }
});
document.addEventListener("DOMContentLoaded", () => {
    const btnGuest = document.getElementById("btn-guest");
    const nameModal = document.getElementById("name-modal");
    const inputName = document.getElementById("username-input");
    const btnLetsGo = document.getElementById("btn-lets-go");

    // Show name entry modal on guest play click
    btnGuest.addEventListener("click", () => {
        nameModal.classList.remove("hidden");
    });

    // Handle input validation and navigation
    inputName.addEventListener("input", () => {
        if (inputName.value.trim().length > 0) {
            btnLetsGo.style.backgroundColor = "#00ff87";
            btnLetsGo.style.color = "#000";
        } else {
            btnLetsGo.style.backgroundColor = "#2e3752";
            btnLetsGo.style.color = "#94a3b8";
        }
    });

    btnLetsGo.addEventListener("click", () => {
        const name = inputName.value.trim();
        if (name) {
            localStorage.setItem("blitz_username", name);
            window.location.href = "menu.html";
        }
    });
});
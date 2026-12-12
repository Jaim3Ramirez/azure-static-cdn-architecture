
// ==========================================
// 1. CAPTURA DE ELEMENTOS DEL DOM
// ==========================================

const userName = document.querySelector("#userName");

const activeUsers = document.querySelector("#activeUsers");

const requests = document.querySelector("#requests");

const availability = document.querySelector("#availability");

const systemStatus = document.querySelector("#systemStatus");

const updateButton = document.querySelector("#updateButton");

const userInput = document.querySelector("#userInput");

const messageForm = document.querySelector("#messageForm");

const output = document.querySelector("#output");


// ==========================================
// 2. INFORMACIÓN INICIAL
// ==========================================

userName.textContent = "Administrador";

activeUsers.textContent = "1,250";

requests.textContent = "8,430";

availability.textContent = "99.9%";

systemStatus.textContent =
    "Sistema operativo correctamente.";


// ==========================================
// 3. ACTUALIZACIÓN DE MÉTRICAS
// ==========================================

updateButton.addEventListener("click", function () {

    activeUsers.textContent =
        Math.floor(Math.random() * 2000);

    requests.textContent =
        Math.floor(Math.random() * 10000);

    availability.textContent =
        "99.9%";

    systemStatus.textContent =
        "Métricas actualizadas correctamente.";

});


// ==========================================
// 4. PRUEBA DE SEGURIDAD XSS
// ==========================================

messageForm.addEventListener("submit", function (event) {
    event.preventDefault();

    const message = userInput.value;

    if (message.trim() === "") {

        output.textContent =
            "Por favor, introduce un mensaje.";

        return;
    }

    // Inserción segura de texto
    output.textContent = message;

    userInput.value = "";

});

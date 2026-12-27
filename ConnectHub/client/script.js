
const API_URL = "http://localhost:5000/api";

// Get HTML elements
const loginForm = document.getElementById("loginForm");
const registerForm = document.getElementById("registerForm");

const showRegister = document.getElementById("showRegister");
const showLogin = document.getElementById("showLogin");

const toggleText = document.getElementById("toggleText");
const loginToggle = document.getElementById("loginToggle");

const formTitle = document.getElementById("formTitle");
const formSubtitle = document.getElementById("formSubtitle");

const messageBox = document.getElementById("message");

// Display messages
function showMessage(message, type) {
    messageBox.textContent = message;
    messageBox.className = "message " + type;
}

// Clear messages
function clearMessage() {
    messageBox.textContent = "";
    messageBox.className = "message";
}

// Switch to registration
showRegister.addEventListener("click", function () {
    loginForm.classList.add("hidden");
    registerForm.classList.remove("hidden");

    toggleText.classList.add("hidden");
    loginToggle.classList.remove("hidden");

    formTitle.textContent = "Create Account";
    formSubtitle.textContent = "Join the ConnectHub community";

    clearMessage();
});

// Switch to login
showLogin.addEventListener("click", function () {
    registerForm.classList.add("hidden");
    loginForm.classList.remove("hidden");

    loginToggle.classList.add("hidden");
    toggleText.classList.remove("hidden");

    formTitle.textContent = "Welcome Back!";
    formSubtitle.textContent = "Sign in to continue to ConnectHub";

    clearMessage();
});

// USER REGISTRATION
registerForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const name = document.getElementById("registerName").value.trim();
    const username = document.getElementById("registerUsername").value.trim();
    const email = document.getElementById("registerEmail").value.trim();
    const password = document.getElementById("registerPassword").value;

    try {
        const response = await fetch(`${API_URL}/auth/register`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                name,
                username,
                email,
                password
            })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Registration failed");
        }

        showMessage("Account created successfully! Please sign in.", "success");

        registerForm.reset();

        setTimeout(() => {
            showLogin.click();
        }, 1500);

    } catch (error) {
        showMessage(error.message || "Unable to connect to server", "error");
    }
});

// USER LOGIN
loginForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const email = document.getElementById("loginEmail").value.trim();
    const password = document.getElementById("loginPassword").value;

    try {
        const response = await fetch(`${API_URL}/auth/login`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                email,
                password
            })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Login failed");
        }

        // Store authentication details
        localStorage.setItem("connecthubToken", data.token);
        localStorage.setItem("connecthubUser", JSON.stringify(data.user));

        showMessage("Login successful! Redirecting...", "success");

        loginForm.reset();

        // Redirect to dashboard
        setTimeout(() => {
            window.location.href = "home.html";
        }, 1000);

    } catch (error) {
        showMessage(error.message || "Unable to connect to server", "error");
    }
});

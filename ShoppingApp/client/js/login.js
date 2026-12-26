
const API_URL = "http://localhost:5000/api";

const loginForm = document.getElementById("loginForm");
const loginMessage = document.getElementById("loginMessage");
const loginButton = document.getElementById("loginButton");

loginForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;

    loginButton.disabled = true;
    loginButton.textContent = "Logging in...";

    loginMessage.className = "alert d-none";
    loginMessage.textContent = "";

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

        localStorage.setItem("token", data.token);
        localStorage.setItem("user", JSON.stringify(data.user));

        loginMessage.className = "alert alert-success";
        loginMessage.textContent = "Login successful! Redirecting...";

        const checkoutAfterLogin =
            sessionStorage.getItem("checkoutAfterLogin");

        if (checkoutAfterLogin === "true") {
            sessionStorage.removeItem("checkoutAfterLogin");
            window.location.href = "checkout.html";
        } else {
            window.location.href = "index.html";
        }

    } catch (error) {
        loginMessage.className = "alert alert-danger";
        loginMessage.textContent = error.message;
    } finally {
        loginButton.disabled = false;
        loginButton.textContent = "Login";
    }
});

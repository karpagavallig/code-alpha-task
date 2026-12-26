
const API_URL = "http://127.0.0.1:5000/api";

const registerForm = document.getElementById("registerForm");
const registerMessage = document.getElementById("registerMessage");
const registerButton = registerForm.querySelector("button[type='submit']");

registerForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const name = document.getElementById("name").value.trim();
    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;
    const confirmPassword = document.getElementById("confirmPassword").value;

    registerMessage.className = "alert d-none";
    registerMessage.textContent = "";

    if (password !== confirmPassword) {
        registerMessage.className = "alert alert-danger";
        registerMessage.textContent = "Passwords do not match!";
        return;
    }

    registerButton.disabled = true;
    registerButton.textContent = "Creating Account...";

    try {
        const response = await fetch(`${API_URL}/auth/register`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                name,
                email,
                password
            })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Registration failed");
        }

        localStorage.setItem("token", data.token);
        localStorage.setItem("user", JSON.stringify(data.user));

        registerMessage.className = "alert alert-success";
        registerMessage.textContent =
            "Registration successful! Redirecting...";

        const checkoutAfterLogin =
            sessionStorage.getItem("checkoutAfterLogin");

        if (checkoutAfterLogin === "true") {
            sessionStorage.removeItem("checkoutAfterLogin");
            window.location.href = "checkout.html";
        } else {
            window.location.href = "index.html";
        }

    } catch (error) {
        console.error("Registration error:", error);

        registerMessage.className = "alert alert-danger";
        registerMessage.textContent =
            error.message || "Unable to connect to the server.";
    } finally {
        registerButton.disabled = false;
        registerButton.textContent = "Create Account";
    }
});

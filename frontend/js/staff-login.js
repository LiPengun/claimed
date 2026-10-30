/* ==========================================================
   Claimed - js/staff-login.js
   Loaded at the bottom of staff-login.html.
   Handles the login form: logs in (POST /api/auth/login) and sends them to their dashboard, checks who is
   logged in when the page opens (GET /api/auth/me), and logs out.
   ========================================================== */

// Find the parts of the page we need to change
const form = document.getElementById("login-form");
const message = document.getElementById("form-message");
const loggedInBox = document.getElementById("logged-in");

// If we came from register.html (URL ends in ?registered=1), show the green note
if (window.location.search.includes("registered=1")) {
    document.getElementById("registered-note").hidden = false;
}

// When the page opens, ask the backend if someone is already logged in
checkLoggedIn();

async function checkLoggedIn() {
    try {
        const response = await fetch("/api/auth/me");
        if (response.ok) {
            const result = await response.json();
            showLoggedIn(result.account);
        }
        // If it isn't ok (401), nobody is logged in, so we just leave the form showing
    } catch (error) {
        // Server not reachable. The form still shows; the error appears if they try to log in.
    }
}

// Runs when "Log in" is clicked
form.addEventListener("submit", async (event) => {
    // Stop the browser reloading the page, we send the data ourselves
    event.preventDefault();
    message.hidden = true;

    // Turn the form into { email: "...", password: "..." }
    const data = Object.fromEntries(new FormData(form));

    try {
        const response = await fetch("/api/auth/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(data)
        });
        const result = await response.json();

        if (response.ok) {
            // The backend has set the session cookie. result.account has the email and role.
            // Send them straight to their dashboard.
            window.location.href = dashboardFor(result.account.role);
        } else {
            // Usually "Invalid email or password"
            showError(result.message || "Something went wrong. Please try again.");
        }
    } catch (error) {
        showError("Can't reach the server. Make sure it's running and open the page through localhost:8000.");
    }
});

// Runs when "Log out" is clicked
document.getElementById("logout-button").addEventListener("click", async () => {
    try {
        await fetch("/api/auth/logout", { method: "POST" });
    } catch (error) {
        // Even if this fails, show the form again
    }
    loggedInBox.hidden = true;
    form.hidden = false;
    form.reset();   // clears the email and password boxes
});

// Hides the form and shows who is logged in
function showLoggedIn(account) {
    document.getElementById("user-email").textContent = account.email;
    document.getElementById("user-role").textContent = account.role;  // "staff" or "admin"
    document.getElementById("dashboard-link").href = dashboardFor(account.role);
    document.getElementById("registered-note").hidden = true;
    form.hidden = true;
    loggedInBox.hidden = false;
}

// Admins go to the admin dashboard, everyone else (staff) to the staff one
function dashboardFor(role) {
    if (role === "admin") {
        return "admin/dashboard.html";
    }
    return "staff/dashboard.html";
}

// Shows a message in the red box
function showError(text) {
    message.textContent = text;
    message.hidden = false;
}

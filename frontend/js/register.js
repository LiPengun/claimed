/* ==========================================================
   Claimed - js/register.js
   Loaded at the bottom of register.html.
   Handles the venue sign-up form: sends it to the backend (POST /api/venues/register)
   and shows a success or error message.
   ========================================================== */

// Find the form and the message box on the page
const form = document.getElementById("register-form");
const message = document.getElementById("form-message");

// Runs when "Create venue" is clicked (only if the browser's checks pass)
form.addEventListener("submit", async (event) => {
    // Stop the browser reloading the page, we send the data ourselves
    event.preventDefault();
    message.hidden = true;

    // Turn the form into an object like { venueName: "...", email: "..." }
    // (each key is the "name" of an input above)
    const data = Object.fromEntries(new FormData(form));

    try {
        // Send it to the backend as JSON
        const response = await fetch("/api/venues/register", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(data)
        });
        const result = await response.json();

        if (response.ok) {
            // Worked: go to the login page. "?registered=1" tells it to show a success note.
            window.location.href = "staff-login.html?registered=1";
        } else {
            // Didn't work: show the backend's reason, e.g. "Email is already registered"
            showError(result.message || "Something went wrong. Please try again.");
        }
    } catch (error) {
        // The server isn't running, or the page was opened as a file
        showError("Can't reach the server. Make sure it's running and open localhost:8000/register.");
    }
});

// Shows a message in the red box
function showError(text) {
    message.textContent = text;
    message.hidden = false;
}

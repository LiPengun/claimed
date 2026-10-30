/* ==========================================================
   Claimed - js/admin-common.js
   Shared code for the admin Staff and Locations pages.
   Loaded before the page's own script.

   startAdminPage():
   1. Checks who is logged in (GET /api/auth/me).
      Not logged in, or not an admin -> back to the login page.
   2. Puts the email in the bottom of the sidebar.
   3. Gets the venue (GET /api/venue) and puts its name in the sidebar.
   4. Gives the venue back to the page's script, so it can use it
      (e.g. the Locations page needs venue.locations).

   It also handles the "Log out" button.
   ========================================================== */

async function startAdminPage() {
    // 1. Who is logged in?
    try {
        const response = await fetch("/api/auth/me");

        if (response.status === 401) {
            window.location.href = "../staff-login.html";
            return null;
        }

        const result = await response.json();

        // Staff members aren't allowed on the admin pages
        if (result.account.role !== "admin") {
            window.location.href = "../staff-login.html";
            return null;
        }

        // 2. Email and first letter in the sidebar
        const email = result.account.email;
        document.getElementById("user-email").textContent = email;
        document.getElementById("user-initials").textContent = email[0].toUpperCase();
    } catch (error) {
        // Server not running. Carry on so the page still shows.
    }

    // 3. The venue
    try {
        const response = await fetch("/api/venue");
        if (!response.ok) {
            return null;
        }

        const result = await response.json();
        const venue = result.venue;

        document.getElementById("venue-name").textContent = venue.name;
        document.getElementById("venue-initial").textContent = venue.name[0].toUpperCase();

        // 4. Give the venue to the page's script
        return venue;
    } catch (error) {
        return null;
    }
}

// "Log out" in the sidebar
document.getElementById("logout-button").addEventListener("click", async () => {
    try {
        await fetch("/api/auth/logout", { method: "POST" });
    } catch (error) {
        // Even if this fails, still go to the login page
    }
    window.location.href = "../staff-login.html";
});

// Shows a green (success) or red (error) message in a box on the page
function showMessage(element, text, isError) {
    element.textContent = text;
    element.className = isError ? "form-message error" : "form-message success";
    element.hidden = false;
}

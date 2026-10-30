/* ==========================================================
   Claimed - js/admin-sidebar.js
   Loaded on every admin page, straight after the top bar.

   THE PROBLEM IT FIXES
   Each admin page starts with placeholder text in the sidebar
   ("Your venue", "V", "Loading...") until its own script gets the real
   venue name and email from the backend. So every time you switch pages
   you'd see the placeholders flash up for a second.

   HOW IT WORKS
   1. When you leave a page, we remember the venue name and email that
      were showing (sessionStorage = memory that lasts until the tab closes).
   2. When the next page opens, we put them straight back in before the
      page has even finished loading, so the sidebar looks the same.
   3. The page's own script still loads the real details afterwards,
      so if anything changed (e.g. the venue was renamed) it gets updated.
   4. Logging out clears the memory, so the next person doesn't see it.
   ========================================================== */

// Put the remembered name and email in straight away
fillFromMemory();

function fillFromMemory() {
    const venueName = sessionStorage.getItem("venueName");
    const email = sessionStorage.getItem("email");

    if (venueName) {
        document.getElementById("venue-name").textContent = venueName;
        document.getElementById("venue-initial").textContent = venueName[0].toUpperCase();
    }

    if (email) {
        document.getElementById("user-email").textContent = email;
        document.getElementById("user-initials").textContent = email[0].toUpperCase();
    }
}

// Set to true when "Log out" is clicked, so we don't save anything on the way out
let loggingOut = false;

// "pagehide" runs when you leave the page (clicking a link, going back, etc.)
window.addEventListener("pagehide", () => {
    if (loggingOut) {
        return;
    }

    const venueName = document.getElementById("venue-name").textContent.trim();
    const email = document.getElementById("user-email").textContent.trim();

    // Only remember real details, not the placeholder text
    if (venueName !== "" && venueName !== "Your venue") {
        sessionStorage.setItem("venueName", venueName);
    }
    if (email.includes("@") && email !== "admin@venue.ie") {
        sessionStorage.setItem("email", email);
    }
});

// Forget everything when logging out
document.getElementById("logout-button").addEventListener("click", () => {
    loggingOut = true;
    sessionStorage.removeItem("venueName");
    sessionStorage.removeItem("email");
});

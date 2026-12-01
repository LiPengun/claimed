/* ==========================================================
   Claimed - js/admin-dashboard.js
   Loaded at the bottom of admin/dashboard.html.
   1. Checks who is logged in (GET /api/auth/me). Not logged in -> login page.
   2. Puts the venue name in the sidebar and fills the "Venue details" card (GET /api/venue).
   3. Counts the found items for the stat cards (GET /staff/item/get/all).
   4. Counts the matches waiting for review (GET /staff/matches).
   5. Counts the active staff accounts and fills the "Staff" card (GET /api/staff).
   6. Handles the "Log out" button (POST /api/auth/logout).

   If a request fails (e.g. a route isn't finished yet), the stat cards
   just show "–".
   ========================================================== */

// Start everything when the page opens
loadPage();

async function loadPage() {
    const account = await getAccount();

    // null means "not logged in", so go to the login page
    if (account === null) {
        window.location.href = "../staff-login.html";
        return;
    }

    // Staff members aren't allowed on the admin pages
    if (account && account.role !== "admin") {
        window.location.href = "../staff-login.html";
        return;
    }

    if (account) {
        showUser(account);
    }

    loadVenue();
    loadItems();
    loadMatches();
    loadStaff();
}

// Asks the backend who is logged in.
// Returns the account, null if nobody is logged in,
// or undefined if the server couldn't be reached (so we don't redirect by mistake).
async function getAccount() {
    try {
        const response = await fetch("/api/auth/me");
        if (response.status === 401) {
            return null;
        }
        if (response.ok) {
            const result = await response.json();
            return result.account;
        }
    } catch (error) {
        // Server not running. Leave the example text showing.
    }
    return undefined;
}

// Puts the email and first letter in the bottom of the sidebar
function showUser(account) {
    document.getElementById("user-email").textContent = account.email;
    document.getElementById("user-initials").textContent = account.email[0].toUpperCase();
}

// Gets the venue. Puts its name in the sidebar,
// and fills in the "Venue details" card.
async function loadVenue() {
    try {
        const response = await fetch("/api/venue");
        if (!response.ok) return;

        const result = await response.json();
        const venue = result.venue;

        document.getElementById("venue-name").textContent = venue.name;
        document.getElementById("venue-initial").textContent = venue.name[0].toUpperCase();

        // Venue details card. "|| '–'" shows a dash if that detail is empty (e.g. no Eircode).
        document.getElementById("venue-detail-name").textContent = venue.name;
        document.getElementById("venue-detail-type").textContent = venue.type || "–";
        document.getElementById("venue-detail-address").textContent = venue.address || "–";
        document.getElementById("venue-detail-city").textContent = venue.city || "–";
        document.getElementById("venue-detail-eircode").textContent = venue.eircode || "–";
        document.getElementById("venue-detail-phone").textContent = venue.phone || "–";
    } catch (error) {
        // Keep "Your venue" and the dashes
    }
}

// Gets the found items and counts them for the "Items logged" and "Items returned" cards
async function loadItems() {
    try {
        const response = await fetch("/staff/item/get/all");
        if (!response.ok) return;

        const result = await response.json();
        const items = result.data.itemsReports;

        document.getElementById("stat-items").textContent = items.length;

        // Count the returned ones. .filter() keeps only the items whose status is "returned".
        const returned = items.filter(item => item.status === "returned").length;
        document.getElementById("stat-returned").textContent = returned;
    } catch (error) {
        // Leave the "–"
    }
}

// Counts the suggested matches for the "Matches to review" card.
// The backend already leaves out pairs that were approved or rejected,
// so every match in the list is still waiting for staff.
async function loadMatches() {
    try {
        const response = await fetch("/staff/matches");
        if (!response.ok) return;

        const result = await response.json();
        const matches = result.data.matches;

        document.getElementById("stat-matches").textContent = matches.length;
    } catch (error) {
        // Leave the "–"
    }
}

// Gets the venue's staff accounts. Counts the active ones for the stat card
// and lists the first 5 in the "Staff" card.
async function loadStaff() {
    const list = document.getElementById("staff-list");

    try {
        const response = await fetch("/api/staff");
        if (!response.ok) {
            list.innerHTML = '<li class="muted">Couldn\'t load staff yet.</li>';
            return;
        }

        const result = await response.json();
        const staff = result.staff;
        const active = staff.filter(person => person.active).length;

        document.getElementById("stat-staff").textContent = active;

        list.innerHTML = "";   // remove the "will show here" message

        if (staff.length === 0) {
            list.innerHTML = '<li class="muted">No staff yet. Add your first staff member.</li>';
            return;
        }

        // .slice(0, 5) takes the first 5 people
        for (const person of staff.slice(0, 5)) {
            const row = document.createElement("li");
            row.innerHTML = '<span class="avatar"></span><span class="staff-email"></span><span class="status"></span>';

            // textContent (not innerHTML) so odd characters in an email are shown safely
            row.querySelector(".avatar").textContent = person.email[0].toUpperCase();
            row.querySelector(".staff-email").textContent = person.email;

            const status = row.querySelector(".status");
            status.textContent = person.active ? "Active" : "Deactivated";
            status.classList.add(person.active ? "green" : "grey");

            list.appendChild(row);
        }
    } catch (error) {
        list.innerHTML = '<li class="muted">Couldn\'t load staff yet.</li>';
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

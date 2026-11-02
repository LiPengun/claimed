/* ==========================================================
   Claimed - js/staff-dashboard.js
   Loaded at the bottom of staff/dashboard.html.
   1. Checks who is logged in (GET /api/auth/me). Not logged in -> login page.
      Staff AND admins are allowed on this page.
   2. Puts the venue name in the sidebar and gets its retention days (GET /api/venues/:id).
   3. Gets the found items (GET /item/get), counts them for the
      stat cards and shows them in the table.
   4. Filters the table when you type in the search box or change a dropdown.
   5. Handles the "Log out" button (POST /api/auth/logout).
   ========================================================== */

// Every found item from the backend. We keep them here so the
// search and filters can use them without asking the backend again.
let allItems = [];

// How many days the venue keeps unclaimed items (set by the admin in Settings).
// 90 is the default, used until the venue loads.
let retentionDays = 90;

// Start everything when the page opens
loadPage();

async function loadPage() {
    const account = await getAccount();

    // null means "not logged in", so go to the login page
    if (account === null) {
        window.location.href = "../staff-login.html";
        return;
    }

    if (account) {
        showUser(account);
        // "await" so we have the retention days before counting "Need attention"
        await loadVenue(account.venueId);
    }

    loadItems();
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
        // Server not running. Leave the placeholder text showing.
    }
    return undefined;
}

// Puts the email and first letter in the bottom of the sidebar.
// Admins also get "Venue admin" under the venue name and a link back to their dashboard.
function showUser(account) {
    document.getElementById("user-email").textContent = account.email;
    document.getElementById("user-initials").textContent = account.email[0].toUpperCase();

    if (account.role === "admin") {
        document.getElementById("user-role").textContent = "Venue admin";
        document.getElementById("admin-link").hidden = false;
    }
}

// Gets the venue's name for the sidebar and its retention days.
// (GET /api/venue is admin-only, so we use the public lookup with the venueId instead.)
async function loadVenue(venueId) {
    if (!venueId) return;

    try {
        const response = await fetch("/api/venues/" + venueId);
        if (!response.ok) return;

        const venue = await response.json();
        document.getElementById("venue-name").textContent = venue.name;
        document.getElementById("venue-initial").textContent = venue.name[0].toUpperCase();

        if (venue.retentionDays) {
            retentionDays = venue.retentionDays;
        }
    } catch (error) {
        // Keep "Your venue" and the 90 day default
    }
}

// Gets every found item, then fills the stat cards, the category dropdown and the table
async function loadItems() {
    try {
        const response = await fetch("/item/get");
        if (!response.ok) {
            showTableMessage("Couldn't load found items yet.");
            return;
        }

        const result = await response.json();
        allItems = result.data.lost_items;

        showStats();
        fillCategoryFilter();
        showItems();
    } catch (error) {
        showTableMessage("Can't reach the server. Make sure it's running and open this page through localhost:8000.");
    }
}

// Counts the items for the three stat cards
function showStats() {
    // Items still at the venue (not handed back yet).
    // .filter() keeps only the items that match, .length counts them.
    const inStorage = allItems.filter(item => getStatus(item) !== "returned");

    // Need attention: items in storage whose retention time ends in 7 days or less
    const needAttention = inStorage.filter(item => {
        const daysLeft = getDaysLeft(item);
        return daysLeft !== null && daysLeft <= 7;
    });

    // Match requests: items matched to a lost report, waiting for staff to check
    const matches = allItems.filter(item => getStatus(item) === "matched");

    document.getElementById("stat-storage").textContent = inStorage.length;
    document.getElementById("stat-attention").textContent = needAttention.length;
    document.getElementById("stat-attention-note").textContent =
        "Kept for " + retentionDays + " days. 7 days or less left";
    document.getElementById("stat-matches").textContent = matches.length;
}

// How many days are left before an item's retention time runs out.
// e.g. found 85 days ago at a 90 day venue -> 5 days left.
// Goes below 0 if it's already over. Returns null if the item has no date_found.
function getDaysLeft(item) {
    if (!item.date_found) return null;

    const found = new Date(item.date_found);
    if (isNaN(found)) return null;   // not a real date

    const oneDay = 24 * 60 * 60 * 1000;   // a day in milliseconds
    const daysKept = Math.floor((Date.now() - found) / oneDay);
    return retentionDays - daysKept;
}

// Adds one option to the "All categories" dropdown for each category in the items
function fillCategoryFilter() {
    const select = document.getElementById("filter-category");
    const categories = [];

    for (const item of allItems) {
        const category = getCategory(item);
        // Only add each category once
        if (category !== "–" && !categories.includes(category)) {
            categories.push(category);
        }
    }

    categories.sort();

    for (const category of categories) {
        const option = document.createElement("option");
        option.value = category;
        option.textContent = category;
        select.appendChild(option);
    }
}

// Shows the items that match the search box and dropdowns in the table
function showItems() {
    const table = document.getElementById("items-table");
    const items = getFilteredItems();

    table.innerHTML = "";   // remove the old rows

    document.getElementById("items-count").textContent =
        "Showing " + items.length + " of " + allItems.length + " items";

    if (allItems.length === 0) {
        showTableMessage('No found items yet. Click "+ Log found item" to add the first one.');
        return;
    }

    if (items.length === 0) {
        showTableMessage("No items match your search.");
        return;
    }

    for (const item of items) {
        const row = document.createElement("tr");

        // The empty layout of the row. The values get put in below with textContent.
        row.innerHTML =
            '<td><div class="item-cell">' +
                '<span class="table-thumb"></span>' +
                '<span><a class="item-name"></a><small class="item-sub"></small></span>' +
            '</div></td>' +
            '<td class="item-category"></td>' +
            '<td class="item-location"></td>' +
            '<td class="item-date"></td>' +
            '<td><span class="status item-status"></span></td>' +
            '<td class="chevron">&rsaquo;</td>';

        // textContent (not innerHTML) so odd characters in the data are shown safely
        const link = "item-details.html?id=" + item._id;
        row.querySelector(".table-thumb").textContent = getIcon(item);
        row.querySelector(".item-name").textContent = getName(item);
        row.querySelector(".item-name").href = link;
        row.querySelector(".item-sub").textContent = "Ref #" + item._id + " · " + (item.description || "No description");
        row.querySelector(".item-category").textContent = getCategory(item);
        row.querySelector(".item-location").textContent = item.location || "–";
        row.querySelector(".item-date").textContent = formatDate(item.date_found);

        // Status label with its colour
        const status = getStatus(item);
        const label = row.querySelector(".item-status");
        label.textContent = status[0].toUpperCase() + status.slice(1);   // "found" -> "Found"
        label.classList.add(statusColour(status));

        // Clicking anywhere on the row opens the item
        row.addEventListener("click", () => {
            window.location.href = link;
        });

        table.appendChild(row);
    }
}

// Returns only the items that match the search box and the two dropdowns
function getFilteredItems() {
    const search = document.getElementById("search").value.trim().toLowerCase();
    const category = document.getElementById("filter-category").value;
    const status = document.getElementById("filter-status").value;

    return allItems.filter(item => {
        // Search: join the useful text together and check if the search is in it
        const text = [item.item_type, item.brand, item.description, item.location, "#" + item._id]
            .join(" ")
            .toLowerCase();

        if (search && !text.includes(search)) return false;
        if (category && getCategory(item) !== category) return false;
        if (status && getStatus(item) !== status) return false;

        return true;   // passed every check, so keep it
    });
}

// Puts one message across the whole table, e.g. "Loading..." or an error
function showTableMessage(text) {
    document.getElementById("items-table").innerHTML =
        '<tr><td colspan="6" class="table-message"></td></tr>';
    document.querySelector(".table-message").textContent = text;
}


/* ---------------- Small helpers ---------------- */

// "iphone" -> "Iphone"
function capitalise(text) {
    if (!text) return "";
    return text[0].toUpperCase() + text.slice(1);
}

// The category is the item type, e.g. "Jacket"
function getCategory(item) {
    return capitalise(item.item_type) || "–";
}

// The bold name in the table, e.g. "Apple Iphone". Leaves the brand out if it's "unknown".
function getName(item) {
    const type = capitalise(item.item_type) || "Item";
    if (item.brand && item.brand.toLowerCase() !== "unknown") {
        return item.brand + " " + type;
    }
    return type;
}

// Items without a status yet count as "found"
function getStatus(item) {
    return (item.status || "found").toLowerCase();
}

// The colour of each status label (the colours are in css/staff.css)
function statusColour(status) {
    if (status === "matched") return "orange";
    if (status === "returned") return "green";
    return "grey";
}

// A small picture for each kind of item. Anything we don't know gets a box.
function getIcon(item) {
    const type = (item.item_type || "").toLowerCase();

    if (type.includes("phone") || type.includes("android")) return "📱";
    if (type.includes("wallet") || type.includes("purse")) return "👛";
    if (type.includes("key")) return "🔑";
    if (type.includes("bag")) return "👜";
    if (type.includes("headphone") || type.includes("airpod")) return "🎧";
    if (type.includes("jacket") || type.includes("coat") || type.includes("trouser") || type.includes("cloth")) return "🧥";
    if (type.includes("card") || type.includes("id")) return "💳";
    if (type.includes("jewel") || type.includes("ring") || type.includes("watch")) return "💍";
    return "📦";
}

// "2026-10-14T14:30" -> "14 Oct, 14:30". Shows "–" if there's no date.
function formatDate(value) {
    if (!value) return "–";

    const date = new Date(value);
    if (isNaN(date)) return "–";   // not a real date

    const day = date.toLocaleDateString("en-IE", { day: "numeric", month: "short" });
    const time = date.toLocaleTimeString("en-IE", { hour: "2-digit", minute: "2-digit" });
    return day + ", " + time;
}


/* ---------------- Search, filters and log out ---------------- */

// Re-draw the table every time the search or a dropdown changes
document.getElementById("search").addEventListener("input", showItems);
document.getElementById("filter-category").addEventListener("change", showItems);
document.getElementById("filter-status").addEventListener("change", showItems);

// "Log out" in the sidebar
document.getElementById("logout-button").addEventListener("click", async () => {
    try {
        await fetch("/api/auth/logout", { method: "POST" });
    } catch (error) {
        // Even if this fails, still go to the login page
    }
    window.location.href = "../staff-login.html";
});

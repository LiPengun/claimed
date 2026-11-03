/* ==========================================================
   Claimed - js/staff-dashboard.js
   Loaded at the bottom of staff/dashboard.html, AFTER js/staff-common.js.
   1. startStaffPage() (in staff-common.js) checks who is logged in and
      fills the sidebar. Not logged in -> login page.
   2. Gets the found items (GET /item/get), counts them for the
      stat cards and shows them in the table.
   3. Filters the table when you type in the search box or change a dropdown.
   ========================================================== */

// Every found item from the backend. We keep them here so the
// search and filters can use them without asking the backend again.
let allItems = [];

// How many days the venue keeps unclaimed items (set by the admin in Settings).
// 90 is the default, used if the venue doesn't load.
let retentionDays = 90;

// The logged-in person's venue. Used to only show this venue's items.
let myVenueId = "";
let myVenueName = "";

// Start everything when the page opens
loadPage();

async function loadPage() {
    const page = await startStaffPage();

    // null means "not logged in" (startStaffPage is already sending them to the login page)
    if (page === null) return;

    if (page.account) myVenueId = page.account.venueId;
    if (page.venue) {
        myVenueName = page.venue.name;
        retentionDays = page.venue.retentionDays || 90;
    }

    loadItems();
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
        // /item/get sends every venue's items, so keep only the ones from our venue
        allItems = result.data.lost_items.filter(isFromMyVenue);

        showStats();
        fillCategoryFilter();
        showItems();
    } catch (error) {
        showTableMessage("Can't reach the server. Make sure it's running and open this page through localhost:8000.");
    }
}

// Counts the items for the three stat cards
function showStats() {
    // Every found item still in the database is at the venue.
    // (.filter() keeps only the items that match, .length counts them.)
    const inStorage = allItems;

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
// Goes below 0 if it's already over. Returns null if the item has no date.
function getDaysLeft(item) {
    if (!item.date) return null;

    const found = new Date(item.date);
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
        // Only add each category once
        if (item.category && !categories.includes(item.category)) {
            categories.push(item.category);
        }
    }

    categories.sort();

    for (const category of categories) {
        const option = document.createElement("option");
        option.value = category;                   // e.g. "device"
        option.textContent = categoryLabel(category);   // e.g. "Phone / device"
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
        row.querySelector(".item-sub").textContent = "Ref #" + item._id + " · " + (item.extra_details || "No extra details");
        row.querySelector(".item-category").textContent = categoryLabel(item.category);
        row.querySelector(".item-location").textContent = getAnswer(item, "venue_location") || "–";
        row.querySelector(".item-date").textContent = formatDate(item.date, item.time);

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
        const text = [getName(item), categoryLabel(item.category), getAnswer(item, "venue_location"), item.extra_details, "#" + item._id]
            .join(" ")
            .toLowerCase();

        if (search && !text.includes(search)) return false;
        if (category && item.category !== category) return false;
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


/* ---------------- Small helpers ----------------
   capitalise, getAnswer, categoryLabel, getName, getStatus, statusColour,
   getIcon and formatDate are in js/staff-common.js (shared with other staff pages). */

// Is this item from the logged-in person's venue?
// Uses venueId if the item has one, otherwise the venue name.
function isFromMyVenue(item) {
    // Server couldn't tell us the venue, so show everything rather than nothing
    if (!myVenueId) return true;

    if (item.venueId) {
        return item.venueId === myVenueId;
    }
    return item.venue === myVenueName;
}


/* ---------------- Search and filters ---------------- */

// Re-draw the table every time the search or a dropdown changes
document.getElementById("search").addEventListener("input", showItems);
document.getElementById("filter-category").addEventListener("change", showItems);
document.getElementById("filter-status").addEventListener("change", showItems);

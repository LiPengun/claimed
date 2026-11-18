/* ==========================================================
   Claimed - js/staff-dashboard.js
   Loaded at the bottom of staff/dashboard.html, AFTER js/staff-common.js.
   1. startStaffPage() (in staff-common.js) checks who is logged in and
      fills the sidebar. Not logged in -> login page.
   2. Uses the venue's found items (startStaffPage gets them), counts them
      for the stat cards and shows them in the table.
   3. Filters the table when you type in the search box or change a dropdown.
   ========================================================== */

// Every found item at the venue. We keep them here so the
// search and filters can use them without asking the backend again.
let allItems = [];

// How many days the venue keeps unclaimed items (set by the admin in Settings)
let retentionDays = 90;

// Start everything when the page opens
loadPage();

async function loadPage() {
    // startStaffPage() (in staff-common.js) checks the login, fills the sidebar
    // and gets this venue's items
    const page = await startStaffPage();

    // null means "not logged in" (startStaffPage is already sending them to the login page)
    if (page === null) return;

    retentionDays = page.retentionDays;

    if (page.items === null) {
        showTableMessage("Can't load found items. Make sure the server is running and open this page through localhost:8000.");
        return;
    }

    allItems = page.items;
    showStats();
    fillCategoryFilter();
    showItems();

    // The "Match requests" number comes from the Matches page's list, see below
    showMatchRequests();
}

// Counts the suggested matches waiting for staff to approve or reject.
// Uses GET /staff/matches, the same list the Matches page shows, so the
// two pages always agree. (Items only get a matched_with_document_id AFTER
// staff approve, so counting those would always say 0 for new requests.)
async function showMatchRequests() {
    try {
        const response = await fetch("/staff/matches");
        if (!response.ok) return;   // leave the number as it is

        const result = await response.json();
        const matches = result.data.matches || [];
        document.getElementById("stat-matches").textContent = matches.length;
    } catch (error) {
        // Server not reachable: leave the number as it is
    }
}

// Counts the items for the first two stat cards
function showStats() {
    // Every found item still in the database is at the venue.
    // (.filter() keeps only the items that match, .length counts them.)
    // Returned items have gone back to their owner, so they don't count.
    const inStorage = allItems.filter(item => getStatus(item) !== "returned");

    // Need attention: items kept too long (7 days or less left, or already over).
    // getKeptTooLong is in staff-common.js, so it counts the same as the sidebar circle.
    const needAttention = getKeptTooLong(inStorage, retentionDays);

    document.getElementById("stat-storage").textContent = inStorage.length;
    document.getElementById("stat-attention").textContent = needAttention.length;
    document.getElementById("stat-attention-note").textContent =
        "Kept for " + retentionDays + " days. 7 days or less left";
    // "Match requests" is filled in by showMatchRequests()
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

/* ---------------- Search and filters ---------------- */

// Re-draw the table every time the search or a dropdown changes
document.getElementById("search").addEventListener("input", showItems);
document.getElementById("filter-category").addEventListener("change", showItems);
document.getElementById("filter-status").addEventListener("change", showItems);

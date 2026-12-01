/* ==========================================================
   Claimed - js/staff-kept-too-long.js
   Loaded at the bottom of staff/kept-too-long.html, AFTER js/staff-common.js.
   1. startStaffPage() (in staff-common.js) checks the login, fills the
      sidebar and gets the venue's found items.
   2. getKeptTooLong() (also in staff-common.js) picks out the items with
      7 days or less left. They're split into two tables:
        - past the retention period (0 days or less left)
        - ending in the next 7 days (1 to 7 days left)
   3. "Remove" deletes an item for good (DELETE /staff/item/delete/:id).
   4. The "Expired" table shows items the midnight job has moved off the
      Found items list (GET /expire/item/get/all). "Remove" deletes those
      for good too (DELETE /expire/item/delete/single/:id).
   ========================================================== */

// Every found item at the venue, and how many days the venue keeps them
let allItems = [];
let retentionDays = 90;

// Items the midnight job has moved to the expired collection
let expiredItems = [];

// Start everything when the page opens
setUpScrollHints();
loadPage();

async function loadPage() {
    const page = await startStaffPage();
    if (page === null) return;   // not logged in, already going to the login page

    retentionDays = page.retentionDays;

    if (page.items === null) {
        showPageMessage("Can't load found items. Make sure the server is running and open this page through localhost:8000.", true);
        return;
    }

    allItems = page.items;

    // Put the venue's real number of days in the intro
    document.getElementById("intro").textContent =
        "Your venue keeps unclaimed items for " + retentionDays + " days. " +
        "These items have reached that, or will in the next 7 days. " +
        "Hand them back to their owner, or remove them once they've been donated or thrown out.";

    document.getElementById("page-message").hidden = true;
    document.getElementById("kept-area").hidden = false;
    showItems();
    loadExpired();
}

// Fills both tables (and is run again after an item is removed)
function showItems() {
    // Already sorted most overdue first
    const kept = getKeptTooLong(allItems, retentionDays);

    // 0 days or less left = the time is up. 1 to 7 = ending soon.
    const overdue = kept.filter(item => getDaysLeft(item, retentionDays) <= 0);
    const soon = kept.filter(item => getDaysLeft(item, retentionDays) > 0);

    fillTable("overdue-table", overdue, "Nothing is past the retention period.");
    fillTable("soon-table", soon, "Nothing ends in the next 7 days.");

    document.getElementById("overdue-count").textContent = overdue.length;
    document.getElementById("soon-count").textContent = soon.length;

    // Keep the sidebar's orange circle up to date too
    updateKeptTooLongCount(allItems, retentionDays);

    // Items without a date can't be checked, so say how many there are
    const noDate = allItems.filter(item => getDaysKept(item) === null).length;
    const note = document.getElementById("no-date-note");
    note.hidden = noDate === 0;
    note.textContent = noDate === 1
        ? "1 item has no date found, so it can't be checked."
        : noDate + " items have no date found, so they can't be checked.";

    updateScrollHints();
}

// Puts one row per item in a table, or a message if there are none
function fillTable(tableId, items, emptyText) {
    const table = document.getElementById(tableId);
    table.innerHTML = "";

    if (items.length === 0) {
        table.innerHTML = '<tr><td colspan="6" class="table-message"></td></tr>';
        table.querySelector(".table-message").textContent = emptyText;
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
            '<td class="item-location"></td>' +
            '<td class="item-date"></td>' +
            '<td class="item-kept"></td>' +
            '<td><span class="status item-left"></span></td>' +
            '<td class="row-actions">' +
                '<a class="text-button view-link">View</a>' +
                '<button type="button" class="remove-button">Remove</button>' +
            '</td>';

        const link = "item-details.html?id=" + item._id;
        const daysKept = getDaysKept(item);
        const daysLeft = getDaysLeft(item, retentionDays);

        row.querySelector(".table-thumb").textContent = getIcon(item);
        row.querySelector(".item-name").textContent = getName(item);
        row.querySelector(".item-name").href = link;
        row.querySelector(".item-sub").textContent = "Ref #" + item._id + " · " + categoryLabel(item.category);
        row.querySelector(".item-location").textContent = getAnswer(item, "venue_location") || "–";
        row.querySelector(".item-date").textContent = formatDate(item.date, item.time);
        row.querySelector(".item-kept").textContent = daysKept === 1 ? "1 day" : daysKept + " days";
        row.querySelector(".view-link").href = link;

        // e.g. "12 days over" (red), "Ends today" (red) or "3 days left" (orange)
        const left = row.querySelector(".item-left");
        left.textContent = daysLeftText(daysLeft);
        left.classList.add(daysLeft <= 0 ? "red" : "orange");

        row.querySelector(".remove-button").addEventListener("click", () => removeItem(item));

        table.appendChild(row);
    }
}

/* ---------------- Expired items ---------------- */

// Gets the venue's expired items from the backend
async function loadExpired() {
    try {
        const response = await fetch("/expire/item/get/all");
        if (!response.ok) throw new Error("Couldn't load expired items");

        const result = await response.json();
        expiredItems = result.itemsDocumentArray;
        showExpired();
    } catch (error) {
        const table = document.getElementById("expired-table");
        table.innerHTML = '<tr><td colspan="6" class="table-message">Couldn\'t load expired items.</td></tr>';
    }
}

// Fills the "Expired" table (and is run again after one is removed)
function showExpired() {
    const table = document.getElementById("expired-table");
    table.innerHTML = "";
    document.getElementById("expired-count").textContent = expiredItems.length;

    if (expiredItems.length === 0) {
        table.innerHTML = '<tr><td colspan="6" class="table-message">No expired items.</td></tr>';
        updateScrollHints();
        return;
    }

    for (const item of expiredItems) {
        const row = document.createElement("tr");

        // Same layout as the other tables, but no "View" link
        // (the item details page only opens items still on the Found items list)
        row.innerHTML =
            '<td><div class="item-cell">' +
                '<span class="table-thumb"></span>' +
                '<span><strong class="item-name"></strong><small class="item-sub"></small></span>' +
            '</div></td>' +
            '<td class="item-location"></td>' +
            '<td class="item-date"></td>' +
            '<td class="item-expired"></td>' +
            '<td><span class="status grey">Expired</span></td>' +
            '<td class="row-actions">' +
                '<button type="button" class="remove-button">Remove</button>' +
            '</td>';

        row.querySelector(".table-thumb").textContent = getIcon(item);
        row.querySelector(".item-name").textContent = getName(item);
        // former_staff_form_id is the Ref # it had on the Found items list
        row.querySelector(".item-sub").textContent = "Ref #" + item.former_staff_form_id + " · " + categoryLabel(item.category);
        row.querySelector(".item-location").textContent = getAnswer(item, "venue_location") || "–";
        row.querySelector(".item-date").textContent = formatDate(item.date, item.time);
        row.querySelector(".item-expired").textContent = item.sent_on ? formatDate(item.sent_on) : "–";

        row.querySelector(".remove-button").addEventListener("click", () => removeExpired(item));

        table.appendChild(row);
    }

    updateScrollHints();
}


/* ---------------- "Scroll for more" hints ----------------
   Each table is a set height (see .kept-stack in css/staff.css).
   When a table has more rows than fit, it gets:
     - a white fade over its bottom edge, so the cut-off row looks cut off
     - a line underneath: "Scroll inside the table to see all 12 items"
   Both go away once you've scrolled to the bottom of that table. */

// Runs once: adds an empty hint under each table, and watches each table for scrolling
function setUpScrollHints() {
    for (const card of document.querySelectorAll(".kept-stack .table-card")) {
        const hint = document.createElement("p");
        hint.className = "scroll-hint";
        hint.hidden = true;
        card.after(hint);   // straight after the table

        const scrollBox = card.querySelector(".table-scroll");
        scrollBox.addEventListener("scroll", () => updateOneHint(card));
    }

    // The window getting bigger or smaller can change whether a table needs scrolling
    window.addEventListener("resize", updateScrollHints);
}

// Checks all three tables (run after a table is filled or an item is removed)
function updateScrollHints() {
    for (const card of document.querySelectorAll(".kept-stack .table-card")) {
        updateOneHint(card);
    }
}

// Shows or hides the fade and the hint for one table
function updateOneHint(card) {
    const scrollBox = card.querySelector(".table-scroll");
    const hint = card.nextElementSibling;

    // scrollHeight = height of everything inside, clientHeight = the height you can see
    const hasMore = scrollBox.scrollHeight > scrollBox.clientHeight + 1;
    // + 2 so being a pixel off the bottom still counts as the bottom
    const atBottom = scrollBox.scrollTop + scrollBox.clientHeight + 2 >= scrollBox.scrollHeight;

    card.classList.toggle("has-more", hasMore && !atBottom);

    const rowCount = card.querySelectorAll("tbody tr").length;
    hint.hidden = !hasMore;
    hint.textContent = atBottom
        ? "That's all " + rowCount + " items"
        : "↓ Scroll inside the table to see all " + rowCount + " items";
}

// "Remove" on an expired item: deletes it for good
async function removeExpired(item) {
    if (!confirm('Remove "' + getName(item) + '" for good? Only do this once it\'s been donated or thrown out.')) return;

    try {
        const response = await fetch("/expire/item/delete/single/" + item._id, { method: "DELETE" });
        if (!response.ok) throw new Error("Delete failed");

        expiredItems = expiredItems.filter(other => other._id !== item._id);
        showExpired();
        showPageMessage('"' + getName(item) + '" was removed.', false);
    } catch (error) {
        showPageMessage("Couldn't remove the item. Please try again.", true);
    }
}

// 5 -> "5 days left", 1 -> "1 day left", 0 -> "Ends today", -3 -> "3 days over"
function daysLeftText(daysLeft) {
    if (daysLeft === 0) return "Ends today";
    if (daysLeft > 0) return daysLeft === 1 ? "1 day left" : daysLeft + " days left";

    const over = -daysLeft;
    return over === 1 ? "1 day over" : over + " days over";
}

// "Remove": deletes the item for good, then takes it off the page
async function removeItem(item) {
    // Ask first, because it can't be undone
    if (!confirm('Remove "' + getName(item) + '" for good? Only do this once it\'s been donated or thrown out.')) return;

    try {
        const response = await fetch("/staff/item/delete/" + item._id, { method: "DELETE" });
        if (!response.ok) throw new Error("Delete failed");

        // Take it out of our list and draw the tables again
        allItems = allItems.filter(other => other._id !== item._id);
        showItems();
        showPageMessage('"' + getName(item) + '" was removed.', false);
    } catch (error) {
        showPageMessage("Couldn't remove the item. Please try again.", true);
    }
}

// Shows a green (success) or red (error) message above the tables
function showPageMessage(text, isError) {
    const message = document.getElementById("page-message");
    message.textContent = text;
    message.className = isError ? "form-message error" : "form-message success";
    message.hidden = false;
}

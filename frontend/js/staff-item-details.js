/* ==========================================================
   Claimed - js/staff-item-details.js
   Loaded at the bottom of staff/item-details.html, AFTER js/staff-common.js.
   1. Reads the item's id from the address, e.g. item-details.html?id=3
   2. Gets the item and its possible matches (GET /staff/item/get/:id)
      and shows them.
   3. Edit form: saves changes (PATCH /staff/item/patch/:id).
   4. Delete button: deletes the item (DELETE /staff/item/delete/:id).
   ========================================================== */

// The "?id=3" part of the address
const itemId = new URLSearchParams(window.location.search).get("id");

// The item from the backend, and who is logged in
let item = null;
let page = null;

// Fields that aren't item answers, so they're never shown as "details"
// or counted when working out the match %
const NOT_ANSWERS = ["_id", "__v", "category", "venue", "venueId", "email", "staff_name", "staff_id",
    "image", "date", "time", "time_period", "extra_details", "matched_with_document_id", "to_be_deleted"];

// Start everything when the page opens
loadPage();

async function loadPage() {
    page = await startStaffPage();
    if (page === null) return;   // not logged in, already going to the login page

    if (itemId === null) {
        showPageMessage("No item chosen. Go back to Found items and click an item.", true);
        return;
    }

    loadItem();
}

// Gets the item and its matches from the backend, then shows them
async function loadItem() {
    try {
        const response = await fetch("/staff/item/get/" + itemId);
        if (!response.ok) {
            showPageMessage("Couldn't find this item. It may have been deleted.", true);
            return;
        }

        const result = await response.json();
        item = result.mainDocument;

        // Staff can only see items from their own venue
        if (!isFromMyVenue(item)) {
            showPageMessage("This item belongs to a different venue.", true);
            return;
        }

        showItem();
        // matchingDocuments can be missing if the matching code had a problem
        showMatches(Array.isArray(result.matchingDocuments) ? result.matchingDocuments : []);

        document.getElementById("page-message").hidden = true;
        document.getElementById("item-area").hidden = false;
        document.getElementById("item-actions").hidden = false;
    } catch (error) {
        showPageMessage("Can't reach the server. Make sure it's running and open this page through localhost:8000.", true);
    }
}

// Is this item from the logged-in person's venue? (venueId if it has one, otherwise the venue name)
function isFromMyVenue(thing) {
    if (!page || !page.account) return true;   // server didn't say, so don't block

    if (thing.venueId) {
        return thing.venueId === page.account.venueId;
    }
    if (page.venue) {
        return thing.venue === page.venue.name;
    }
    return true;
}


/* ---------------- The item (left side) ---------------- */

function showItem() {
    // Photo: show it if the image is a link or a picture, otherwise a big icon
    const photo = document.getElementById("item-photo");
    photo.innerHTML = "";
    if (item.image && (item.image.startsWith("http") || item.image.startsWith("data:image") || item.image.startsWith("/"))) {
        const img = document.createElement("img");
        img.src = item.image;
        img.alt = "Photo of the item";
        photo.appendChild(img);
    } else {
        photo.innerHTML = '<span class="photo-icon"></span><small>No photo</small>';
        photo.querySelector(".photo-icon").textContent = getIcon(item);
    }

    document.getElementById("item-ref").textContent = "Ref #" + item._id;
    document.getElementById("item-name").textContent = getName(item);

    const status = getStatus(item);
    const statusLabel = document.getElementById("item-status");
    statusLabel.textContent = capitalise(status);
    statusLabel.className = "status " + statusColour(status);

    // The details list: category, the item's own answers, then where/when/who
    const rows = [["Category", categoryLabel(item.category)]];
    for (const [label, value] of getItemAnswers(item)) {
        rows.push([label, value]);
    }
    rows.push(["Found at", getAnswer(item, "venue_location") || "–"]);
    rows.push(["Date found", formatDate(item.date, item.time)]);
    if (item.time_period) {
        rows.push(["Time of day", capitalise(item.time_period)]);
    }
    rows.push(["Logged by", item.staff_name || item.email || "–"]);

    const list = document.getElementById("item-details");
    list.innerHTML = "";
    for (const [label, value] of rows) {
        const dt = document.createElement("dt");
        const dd = document.createElement("dd");
        dt.textContent = label;
        dd.textContent = value;   // textContent so odd characters are shown safely
        list.append(dt, dd);
    }

    // Extra details box
    document.getElementById("extra-box").hidden = !item.extra_details;
    document.getElementById("extra-details").textContent = item.extra_details || "";
}

// Returns the item's own answers as [label, value] pairs,
// e.g. [["Brand", "Apple"], ["Colour", "Black"]] for a phone.
function getItemAnswers(thing) {
    const answers = [];

    for (const field of Object.keys(thing)) {
        if (NOT_ANSWERS.includes(field)) continue;
        if (field.endsWith("_other")) continue;   // getAnswer() already uses these
        if (!isAnswerFor(field, thing.category)) continue;

        const value = String(getAnswer(thing, field));
        if (value) {
            // Only capitalise answers typed all in lowercase, so "iPhone 13" stays as it is
            const niceValue = value === value.toLowerCase() ? capitalise(value) : value;
            answers.push([fieldLabel(field, thing.category), niceValue]);
        }
    }
    return answers;
}

// Does this field belong to the category? e.g. "device_brand" belongs to "device".
// (The keys category also has a field just called "keys".)
function isAnswerFor(field, category) {
    return field === category || field.startsWith(category + "_");
}

// "device_has_case" -> "Has case", "keys" -> "Type", "venue_location" -> "Location"
function fieldLabel(field, category) {
    if (field === category) return "Type";
    if (field === "venue_location") return "Location";

    let label = field;
    if (field.startsWith(category + "_")) {
        label = field.slice(category.length + 1);   // remove "device_"
    }
    return capitalise(label.replace(/_/g, " "));    // underscores -> spaces
}


/* ---------------- Possible matches (right side) ---------------- */

function showMatches(reports) {
    // Only reports from our venue, and never the item itself
    reports = reports.filter(report => isFromMyVenue(report));

    document.getElementById("match-count").textContent =
        reports.length === 1 ? "1 possible" : reports.length + " possible";

    const list = document.getElementById("match-list");
    list.innerHTML = "";

    if (reports.length === 0) {
        list.innerHTML = '<li class="muted">No lost reports match this item yet.</li>';
        return;
    }

    // Best 5 only. They already come sorted best first from the backend.
    reports.slice(0, 5).forEach((report, index) => {
        const row = document.createElement("li");
        row.innerHTML =
            '<span class="score-ring"></span>' +
            '<div class="match-info">' +
                '<span class="match-title"><strong></strong></span>' +
                '<small class="match-meta"></small>' +
                '<div class="match-tags"></div>' +
            '</div>' +
            '<a class="orange-link review-link">Review claim</a>';

        row.querySelector(".score-ring").textContent = getScore(report) + "%";
        row.querySelector(".match-title strong").textContent = "#" + (index + 1) + " " + getName(report);

        // "Best match" label on the first one
        if (index === 0) {
            const best = document.createElement("span");
            best.className = "status orange";
            best.textContent = "Best match";
            row.querySelector(".match-title").appendChild(best);
        }

        // Who reported it, and where/when they lost it
        const where = getAnswer(report, "venue_location");
        row.querySelector(".match-meta").textContent =
            (report.email || "No email") + " · Lost " + formatDate(report.date, report.time) + (where ? " at " + where : "");

        // A little tag for each detail that matched, e.g. "✓ Brand"
        const tags = row.querySelector(".match-tags");
        for (const field of report.matched_with || []) {
            if (NOT_ANSWERS.includes(field)) continue;
            const tag = document.createElement("span");
            tag.textContent = "✓ " + fieldLabel(field, item.category);
            tags.appendChild(tag);
        }

        // Goes to the claim review page with both ids
        row.querySelector(".review-link").href = "matches.html?item=" + item._id + "&report=" + report._id;

        list.appendChild(row);
    });
}

// Turns the backend's matching points into a %.
// The backend gives +20 for the same category, +20 for the same venue and +2 for
// every other answer that's the same. Every report here already has the same
// category and venue, so the % only counts the other answers:
// (matching answers) / (answers the item has).
function getScore(report) {
    // How many answers the item has (not counting the "_other" boxes, which only
    // hold the typed text for an "other" answer)
    const itemAnswers = Object.keys(item).filter(field =>
        !NOT_ANSWERS.includes(field) && !field.endsWith("_other") &&
        typeof item[field] === "string" && item[field] !== ""
    ).length;

    if (itemAnswers === 0) return 0;

    const matchingAnswers = Math.max(0, (report.similarity - 40) / 2);
    const percent = Math.round(matchingAnswers / itemAnswers * 100);
    return Math.min(percent, 100);   // never more than 100%
}


/* ---------------- Edit ---------------- */

const editForm = document.getElementById("edit-form");

// "Edit item": fill the form with the current values and show it
document.getElementById("edit-button").addEventListener("click", () => {
    document.getElementById("edit-location").value = getAnswer(item, "venue_location");
    // <input type="date"> wants "2026-10-14", the database has "2026-10-14T00:00:00.000Z"
    document.getElementById("edit-date").value = item.date ? String(item.date).slice(0, 10) : "";
    document.getElementById("edit-time").value = item.time || "";
    document.getElementById("edit-extra").value = item.extra_details || "";

    editForm.hidden = false;
    document.getElementById("edit-location").focus();
});

document.getElementById("cancel-edit").addEventListener("click", () => {
    editForm.hidden = true;
});

// "Save changes"
editForm.addEventListener("submit", async (event) => {
    event.preventDefault();   // we send the data ourselves

    const button = document.getElementById("save-edit");
    button.disabled = true;

    const changes = {
        venue_location: document.getElementById("edit-location").value.trim(),
        venue_location_other: "",   // the typed location replaces any old "other" answer
        date: document.getElementById("edit-date").value,
        time: document.getElementById("edit-time").value,
        extra_details: document.getElementById("edit-extra").value.trim()
    };

    try {
        const response = await fetch("/staff/item/patch/" + item._id, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(changes)
        });

        if (!response.ok) throw new Error("Save failed");

        editForm.hidden = true;
        await loadItem();   // load it again so the page shows the saved values
        showPageMessage("Changes saved.", false);
    } catch (error) {
        showPageMessage("Couldn't save the changes. Please try again.", true);
    }

    button.disabled = false;
});


/* ---------------- Delete ---------------- */

document.getElementById("delete-button").addEventListener("click", async () => {
    // Ask first, because it can't be undone
    if (!confirm("Delete this item for good? This can't be undone.")) return;

    try {
        const response = await fetch("/staff/item/delete/" + item._id, { method: "DELETE" });
        if (!response.ok) throw new Error("Delete failed");

        // Back to the list
        window.location.href = "dashboard.html";
    } catch (error) {
        showPageMessage("Couldn't delete the item. Please try again.", true);
    }
});


/* ---------------- Messages ---------------- */

// Shows a green (success) or red (error) message at the top of the page
function showPageMessage(text, isError) {
    const message = document.getElementById("page-message");
    message.textContent = text;
    message.className = isError ? "form-message error" : "form-message success";
    message.hidden = false;
}

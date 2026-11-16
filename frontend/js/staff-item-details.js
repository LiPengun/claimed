/* ==========================================================
   Claimed - js/staff-item-details.js
   Loaded at the bottom of staff/item-details.html, AFTER js/staff-common.js.
   1. Reads the item's id from the address, e.g. item-details.html?id=3
   2. Gets the item and its possible matches (GET /staff/item/get/single/:id)
      and shows them.
   3. Edit form: saves changes (PATCH /staff/item/patch/:id).
   4. Delete button: deletes the item (DELETE /staff/item/delete/:id).
   5. "Mark as returned" button: once a match has been approved and the
      owner collects the item (PATCH /staff/item/:id/returned).
   ========================================================== */

// The "?id=3" part of the address
const itemId = new URLSearchParams(window.location.search).get("id");

// The item from the backend, and who is logged in
let item = null;
let page = null;

// Fields that aren't item answers, so they're never shown as "details"
// or counted when working out the match %
const NOT_ANSWERS = ["_id", "__v", "category", "venue", "venueId", "email", "staff_name", "staff_id",
    "image", "date", "time", "time_period", "extra_details", "matched_with_document_id", "to_be_deleted",
    "status", "document_type", "matching_id", "non_matching_document_ids", "returned_date",
    "storage_location", "storage_location_other"];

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
        const response = await fetch("/staff/item/get/single/" + itemId);
        if (!response.ok) {
            showPageMessage("Couldn't find this item. It may have been deleted.", true);
            return;
        }

        const result = await response.json();
        item = result.mainDocument;

        // Staff can only see items from their own venue
        if (!isMine(item)) {
            showPageMessage("This item belongs to a different venue.", true);
            return;
        }

        showItem();
        // The backend calls the matches "paginatedDocuments" (the best 10).
        // They can be missing if the matching code had a problem.
        showMatches(Array.isArray(result.paginatedDocuments) ? result.paginatedDocuments : []);

        document.getElementById("page-message").hidden = true;
        document.getElementById("item-area").hidden = false;
        document.getElementById("item-actions").hidden = false;
    } catch (error) {
        showPageMessage("Can't reach the server. Make sure it's running and open this page through localhost:8000.", true);
    }
}

// Is this item (or report) from the logged-in person's venue?
// (isFromMyVenue is in staff-common.js)
function isMine(thing) {
    return isFromMyVenue(thing, page.account, page.venue);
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
    rows.push(["Kept at", getAnswer(item, "storage_location") || "–"]);
    rows.push(["Date found", formatDate(item.date, item.time)]);
    if (item.time_period) {
        rows.push(["Time of day", capitalise(item.time_period)]);
    }
    rows.push(["Logged by", item.staff_name || item.email || "–"]);
    if (status === "returned") {
        rows.push(["Returned", formatDate(item.returned_date)]);
    }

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


/* ---------------- Possible matches (right side) ----------------
   Only a short summary here, e.g. "3 possible matches, best is 85%".
   Approving and rejecting happens on the Matches page (staff/matches.html),
   so the button opens that page showing just this item's matches. */

function showMatches(reports) {
    const summary = document.getElementById("match-summary");
    const button = document.getElementById("review-matches");
    const returnedButton = document.getElementById("mark-returned");
    returnedButton.hidden = true;

    // Already given back to the owner? That's the end of its journey.
    if (getStatus(item) === "returned") {
        document.getElementById("match-count").textContent = "Returned";
        summary.textContent = "Returned to its owner on " + formatDate(item.returned_date) +
            ". It was matched with lost report #" + item.matched_with_document_id + ".";
        button.hidden = true;
        return;
    }

    // Already approved? Say which report it went with, and let staff
    // mark it as returned once the owner collects it.
    if (item.matched_with_document_id !== undefined && item.matched_with_document_id !== null) {
        document.getElementById("match-count").textContent = "Matched";
        summary.textContent = "This item has been matched with lost report #" + item.matched_with_document_id +
            ". Once the owner collects it, mark it as returned.";
        button.hidden = true;
        returnedButton.hidden = false;
        return;
    }

    // Only reports from our venue that haven't already been matched with something else
    reports = reports.filter(report => isMine(report) && report.status !== "validated");

    document.getElementById("match-count").textContent =
        reports.length === 1 ? "1 possible" : reports.length + " possible";

    if (reports.length === 0) {
        summary.textContent = "No lost reports match this item yet.";
        button.hidden = true;
        return;
    }

    // The backend sends them best first, so the first one has the top score
    const best = getScore(reports[0]);
    summary.textContent = (reports.length === 1 ? "1 lost report looks" : reports.length + " lost reports look") +
        " like this item. The best match is " + best + "%.";

    button.href = "matches.html?item=" + item._id;
    button.hidden = false;
}

// Works out the match %: how many of the item's answers the report has the same.
// The backend sends "matched_with", a list of every field that was the same.
// We only count the item's own answers in it (not category, venue, ids or dates),
// because every report here already has the same category and venue.
function getScore(report) {
    // The item's answers (not counting the "_other" boxes, which only
    // hold the typed text for an "Other" answer)
    const itemAnswers = Object.keys(item).filter(field =>
        !NOT_ANSWERS.includes(field) && !field.endsWith("_other") &&
        typeof item[field] === "string" && item[field] !== ""
    );

    if (itemAnswers.length === 0) return 0;

    const matched = (report.matched_with || []).filter(field => itemAnswers.includes(field));
    return Math.round(matched.length / itemAnswers.length * 100);
}


/* ---------------- Edit ---------------- */

const editForm = document.getElementById("edit-form");

// "Edit item": fill the form with the current values and show it
document.getElementById("edit-button").addEventListener("click", () => {
    document.getElementById("edit-location").value = getAnswer(item, "venue_location");
    document.getElementById("edit-storage").value = getAnswer(item, "storage_location");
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
        storage_location: document.getElementById("edit-storage").value.trim(),
        storage_location_other: "", // same for where it's kept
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


/* ---------------- Mark as returned ---------------- */

// The owner has collected the item. The backend also marks its lost report as returned.
document.getElementById("mark-returned").addEventListener("click", async () => {
    const sure = confirm("Mark Ref #" + item._id + " as returned? Only do this once the owner has collected it.");
    if (!sure) return;

    const button = document.getElementById("mark-returned");
    button.disabled = true;   // stops double clicks while it's sending

    try {
        const response = await fetch("/staff/item/" + item._id + "/returned", { method: "PATCH" });

        if (!response.ok) {
            const result = await response.json();
            showPageMessage(result.message || "Couldn't mark the item as returned.", true);
            button.disabled = false;
            return;
        }

        // Load the item again so the status, details and panel all update
        await loadItem();
        showPageMessage("Marked as returned. Its lost report has been updated too.", false);
    } catch (error) {
        showPageMessage("Can't reach the server, so the item wasn't marked as returned.", true);
        button.disabled = false;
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

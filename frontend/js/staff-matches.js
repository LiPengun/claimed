/* ==========================================================
   Claimed - js/staff-matches.js
   Loaded at the bottom of staff/matches.html, AFTER js/staff-common.js.

   1. Gets every suggested match at the venue (GET /staff/matches).
      Each match is { score, matched_with, item, report }:
        item   = a found item logged by staff
        report = a lost report sent in by the public
   2. Shows each match as a card: the item (with its photo, if it has one)
      and the report side by side, with the details that are the same highlighted.
   3. Approve -> PATCH /staff/item/:id/match-reports
      Reject  -> PATCH /staff/item/:id/reject-reports
      The card is taken off the page straight away after either one.

   matches.html?item=3 only shows found item 3's matches
   (that's where the "Review claim" link on the item details page goes).
   ========================================================== */

// Every match from the backend. Kept here so search and filters
// don't need to ask the backend again.
let allMatches = [];

// "?item=3&report=17" from the address (null if they're not there)
const urlParams = new URLSearchParams(window.location.search);
const onlyItemId = urlParams.get("item");
const highlightReportId = urlParams.get("report");

// Fields that aren't item answers, so they're never shown as details
// (same list as in js/staff-item-details.js)
const NOT_ANSWERS = ["_id", "__v", "category", "venue", "venueId", "email", "staff_name", "staff_id",
    "image", "date", "time", "time_period", "extra_details", "matched_with_document_id", "to_be_deleted",
    "document_type", "matching_id", "non_matching_document_ids", "status", "matched_with", "similarity",
    "storage_location", "storage_location_other", "returned_date"];

// Start everything when the page opens
loadPage();

async function loadPage() {
    // startStaffPage() (in staff-common.js) checks the login and fills the sidebar
    const page = await startStaffPage();

    // null means "not logged in" (startStaffPage is already sending them to the login page)
    if (page === null) return;

    try {
        const response = await fetch("/staff/matches");

        if (!response.ok) {
            showCardsMessage("Can't load matches right now. Try refreshing the page.");
            return;
        }

        const result = await response.json();
        allMatches = result.data.matches || [];
    } catch (error) {
        showCardsMessage("Can't reach the server. Make sure it's running and open this page through localhost:8000.");
        return;
    }

    // Opened from an item's page? Only keep that item's matches,
    // and change the page so it's clear you're looking at one item.
    if (onlyItemId !== null) {
        allMatches = allMatches.filter(match => String(match.item._id) === onlyItemId);
        showOneItemView(page.items);
    }

    fillCategoryFilter();
    showMatches();

    // The search box and dropdowns re-draw the cards straight away
    document.getElementById("search").addEventListener("input", showMatches);
    document.getElementById("filter-category").addEventListener("change", showMatches);
    document.getElementById("filter-score").addEventListener("change", showMatches);
}


/* ---------------- One item view (matches.html?item=3) ---------------- */

// Shows the banner at the top, and changes the title and stat card
// labels so they talk about this one item instead of the whole venue.
function showOneItemView(venueItems) {
    // Find the item: from its matches if it has any, otherwise from the venue's items
    let item = allMatches.length > 0 ? allMatches[0].item : null;
    if (item === null && Array.isArray(venueItems)) {
        item = venueItems.find(venueItem => String(venueItem._id) === onlyItemId) || null;
    }

    const name = item ? getName(item) : "Found item";
    const ref = "Ref #" + onlyItemId;

    // Banner
    document.getElementById("item-filter-icon").textContent = item ? getIcon(item) : "📦";
    document.getElementById("item-filter-name").textContent = name;
    document.getElementById("item-filter-ref").textContent =
        item && getAnswer(item, "venue_location") ? ref + " · Found at " + getAnswer(item, "venue_location") : ref;
    document.getElementById("item-filter-details").href = "item-details.html?id=" + onlyItemId;
    document.getElementById("item-filter").hidden = false;

    // Title, intro line and the browser tab
    document.getElementById("page-title").textContent = "Matches for " + name;
    document.getElementById("page-hint").textContent =
        "Lost reports that look like this item, best match first. Approve the real owner's report and reject the wrong ones.";
    document.title = "Matches for " + name + " - Claimed";

    // Stat card labels. "Items with a match" would always be 1 here,
    // so that card shows which item this is instead.
    document.getElementById("stat-total-label").textContent = "Matches for this item";
    document.getElementById("stat-total-note").textContent = "Lost reports waiting for a decision";
    document.getElementById("stat-items-label").textContent = "Found item";
    document.getElementById("stat-items-note").textContent = name;
}


/* ---------------- Stat cards and filters ---------------- */

function showStats() {
    document.getElementById("stat-total").textContent = allMatches.length;
    document.getElementById("stat-strong").textContent = allMatches.filter(match => match.score >= 70).length;

    // One item view: the third card shows the item's ref instead of a count
    if (onlyItemId !== null) {
        document.getElementById("stat-items").textContent = "#" + onlyItemId;
        return;
    }

    // A Set only keeps each item id once
    const itemIds = new Set(allMatches.map(match => match.item._id));
    document.getElementById("stat-items").textContent = itemIds.size;
}

// One option per category that appears in the matches
function fillCategoryFilter() {
    const select = document.getElementById("filter-category");
    const categories = new Set(allMatches.map(match => match.item.category));

    for (const category of categories) {
        const option = document.createElement("option");
        option.value = category;
        option.textContent = categoryLabel(category);
        select.appendChild(option);
    }
}

// The matches that fit the search box and dropdowns
function getFilteredMatches() {
    const search = document.getElementById("search").value.trim().toLowerCase();
    const category = document.getElementById("filter-category").value;
    const minScore = Number(document.getElementById("filter-score").value);

    return allMatches.filter(match => {
        if (category && match.item.category !== category) return false;
        if (match.score < minScore) return false;

        if (search) {
            // Everything you can search by, in one lowercase string
            const text = [
                getName(match.item), getName(match.report),
                match.report.email, getAnswer(match.report, "venue_location"),
                getAnswer(match.item, "venue_location"),
                "#" + match.item._id, "#" + match.report._id
            ].join(" ").toLowerCase();

            if (!text.includes(search)) return false;
        }
        return true;
    });
}


/* ---------------- The match cards ---------------- */

function showMatches() {
    showStats();

    const matches = getFilteredMatches();
    const area = document.getElementById("match-cards");
    area.innerHTML = "";

    document.getElementById("match-count").textContent =
        allMatches.length === 0 ? "" : "Showing " + matches.length + " of " + allMatches.length + " matches";

    if (allMatches.length === 0) {
        showCardsMessage("No suggested matches right now. New ones show up here when a found item looks like a lost report.");
        return;
    }
    if (matches.length === 0) {
        showCardsMessage("No matches fit your search.");
        return;
    }

    matches.forEach((match, index) => {
        const card = buildCard(match, index === 0);
        area.appendChild(card);
    });

    // Came from "Review claim"? Scroll to that report's card.
    const highlighted = area.querySelector(".match-card.highlight");
    if (highlighted) {
        highlighted.scrollIntoView({ behavior: "smooth", block: "center" });
    }
}

// Builds one card: % circle and title at the top, item and report side by side, then the buttons
function buildCard(match, isBest) {
    const item = match.item;
    const report = match.report;

    const card = document.createElement("article");
    card.className = "panel match-card";
    if (highlightReportId !== null && String(report._id) === highlightReportId) {
        card.classList.add("highlight");
    }

    // ---- Top: % circle, title and the "✓ Brand" tags ----
    const head = document.createElement("div");
    head.className = "match-card-head";

    const ring = document.createElement("span");
    ring.className = "score-ring";
    ring.textContent = match.score + "%";
    head.appendChild(ring);

    const info = document.createElement("div");
    info.className = "match-info";

    const title = document.createElement("span");
    title.className = "match-title";
    const titleText = document.createElement("strong");
    titleText.textContent = getName(item) + " ↔ " + getName(report);
    title.appendChild(titleText);
    if (isBest) {
        const best = document.createElement("span");
        best.className = "status orange";
        best.textContent = "Best match";
        title.appendChild(best);
    }
    info.appendChild(title);

    const tags = document.createElement("div");
    tags.className = "match-tags";
    for (const field of match.matched_with) {
        if (NOT_ANSWERS.includes(field)) continue;
        const tag = document.createElement("span");
        tag.textContent = "✓ " + fieldLabel(field, item.category);
        tags.appendChild(tag);
    }
    info.appendChild(tags);
    head.appendChild(info);
    card.appendChild(head);

    // ---- Middle: the found item and the lost report side by side ----
    const compare = document.createElement("div");
    compare.className = "compare-grid";

    compare.appendChild(buildSide(
        "Found item · Ref #" + item._id,
        item,
        [
            ["Found at", getAnswer(item, "venue_location") || "–"],
            ["Kept at", getAnswer(item, "storage_location") || "–"],
            ["Date found", formatDate(item.date, item.time)]
        ],
        match.matched_with,
        "item-details.html?id=" + item._id,
        "Open item"
    ));

    compare.appendChild(buildSide(
        "Lost report · #" + report._id,
        report,
        [
            ["Reported by", report.email || "–"],
            ["Lost at", getAnswer(report, "venue_location") || "–"],
            ["Date lost", formatDate(report.date, report.time)]
        ],
        match.matched_with,
        null,
        null
    ));

    card.appendChild(compare);

    // ---- Bottom: Reject and Approve ----
    const actions = document.createElement("div");
    actions.className = "match-actions";

    const rejectButton = document.createElement("button");
    rejectButton.type = "button";
    rejectButton.className = "btn btn-danger";
    rejectButton.textContent = "Reject";
    rejectButton.addEventListener("click", () => rejectMatch(match, card));

    const approveButton = document.createElement("button");
    approveButton.type = "button";
    approveButton.className = "btn btn-orange";
    approveButton.textContent = "Approve match";
    approveButton.addEventListener("click", () => approveMatch(match, card));

    actions.appendChild(rejectButton);
    actions.appendChild(approveButton);
    card.appendChild(actions);

    return card;
}

// One side of a card (the item OR the report).
// generalRows are the rows that every item has, e.g. ["Found at", "Gate B"].
// The item's own answers (brand, colour...) are added after them,
// and the ones that are the same on both sides get the "same" style.
function buildSide(heading, thing, generalRows, matchedFields, linkUrl, linkText) {
    const side = document.createElement("div");
    side.className = "compare-side";

    // Photo at the top, if there is one (only found items have photos).
    // Same check as the item details page. Clicking it opens the full-size photo.
    if (thing.image && (thing.image.startsWith("http") || thing.image.startsWith("data:image") || thing.image.startsWith("/"))) {
        const photoLink = document.createElement("a");
        photoLink.className = "compare-photo";
        photoLink.href = thing.image;
        photoLink.target = "_blank";

        const img = document.createElement("img");
        img.src = thing.image;
        img.alt = "Photo of " + getName(thing);

        photoLink.appendChild(img);
        side.appendChild(photoLink);
    }

    const eyebrow = document.createElement("span");
    eyebrow.className = "eyebrow";
    eyebrow.textContent = heading;
    side.appendChild(eyebrow);

    const name = document.createElement("h3");
    name.textContent = getName(thing);
    side.appendChild(name);

    const list = document.createElement("dl");
    list.className = "details wide";

    for (const [label, value] of generalRows) {
        addDetailRow(list, label, value, false);
    }

    // The item's answers, e.g. device_brand -> "Brand: Apple"
    for (const field of Object.keys(thing)) {
        if (NOT_ANSWERS.includes(field) || field.endsWith("_other") || field === "venue_location") continue;
        const value = getAnswer(thing, field);
        if (typeof value !== "string" || value === "") continue;

        // Models are left as typed, so "iPhone 13" doesn't become "IPhone 13" (same as getName)
        const shown = field.endsWith("_model") ? value : capitalise(value);
        addDetailRow(list, fieldLabel(field, thing.category), shown, matchedFields.includes(field));
    }
    side.appendChild(list);

    // Extra details, if they wrote any
    if (thing.extra_details) {
        const extra = document.createElement("div");
        extra.className = "extra-box";
        const extraTitle = document.createElement("strong");
        extraTitle.textContent = "Extra details";
        const extraText = document.createElement("p");
        extraText.textContent = thing.extra_details;
        extra.appendChild(extraTitle);
        extra.appendChild(extraText);
        side.appendChild(extra);
    }

    if (linkUrl) {
        const link = document.createElement("a");
        link.className = "orange-link";
        link.href = linkUrl;
        link.textContent = linkText;
        side.appendChild(link);
    }

    return side;
}

// Adds "Label   value" to a details list. same = true highlights it orange.
function addDetailRow(list, label, value, same) {
    const term = document.createElement("dt");
    term.textContent = label;
    const answer = document.createElement("dd");
    answer.textContent = value;
    if (same) {
        term.className = "same";
        answer.className = "same";
    }
    list.appendChild(term);
    list.appendChild(answer);
}

// "device_brand" -> "Brand", "venue_location" -> "Location" (same as js/staff-item-details.js)
function fieldLabel(field, category) {
    if (field === category) return "Type";
    if (field === "venue_location") return "Location";

    let label = field;
    if (field.startsWith(category + "_")) {
        label = field.slice(category.length + 1);   // remove "device_"
    }
    return capitalise(label.replace(/_/g, " "));    // underscores -> spaces
}


/* ---------------- Approve and reject ---------------- */

async function approveMatch(match, card) {
    const sure = confirm("Approve this match? Found item Ref #" + match.item._id +
        " and lost report #" + match.report._id + " will be marked as matched.");
    if (!sure) return;

    setButtonsDisabled(card, true);

    try {
        const response = await fetch("/staff/item/" + match.item._id + "/match-reports", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                client_document_id: match.report._id,
                staff_document_id: match.item._id
            })
        });
        const result = await response.json();

        if (!response.ok) {
            showPageMessage(result.message || "Couldn't approve this match.", true);
            setButtonsDisabled(card, false);
            return;
        }

        // The item and the report are both taken now, so remove every card with either of them
        allMatches = allMatches.filter(other =>
            other.item._id !== match.item._id && other.report._id !== match.report._id
        );
        showPageMessage("Match approved. Ref #" + match.item._id + " is now matched with lost report #" +
            match.report._id + ". Contact " + (match.report.email || "the owner") + " to arrange the return, then press " +
            "\"Mark as returned\" on the item's page once they've collected it.", false);
        showMatches();

    } catch (error) {
        showPageMessage("Can't reach the server, so the match wasn't approved.", true);
        setButtonsDisabled(card, false);
    }
}

async function rejectMatch(match, card) {
    const sure = confirm("Reject this match? It won't be suggested again.");
    if (!sure) return;

    setButtonsDisabled(card, true);

    try {
        const response = await fetch("/staff/item/" + match.item._id + "/reject-reports", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                client_document_id: match.report._id,
                staff_document_id: match.item._id,
                document_type: "staff_form"   // the main document is the found item
            })
        });

        if (!response.ok) {
            const result = await response.json();
            showPageMessage(result.message || "Couldn't reject this match.", true);
            setButtonsDisabled(card, false);
            return;
        }

        // Only this one pair is removed. The item and report can still match other things.
        allMatches = allMatches.filter(other => other !== match);
        showPageMessage("Match rejected. It won't be suggested again.", false);
        showMatches();

    } catch (error) {
        showPageMessage("Can't reach the server, so the match wasn't rejected.", true);
        setButtonsDisabled(card, false);
    }
}

// Stops double clicks while a request is being sent
function setButtonsDisabled(card, disabled) {
    card.querySelectorAll("button").forEach(button => {
        button.disabled = disabled;
    });
}


/* ---------------- Messages ---------------- */

// The message under the page intro: red box if isError is true, green box if not
// (form-message styles are in css/style.css)
function showPageMessage(text, isError) {
    const message = document.getElementById("page-message");
    message.textContent = text;
    message.className = isError ? "form-message error" : "form-message success";
    message.hidden = false;
}

// Grey text where the cards go, e.g. "No matches fit your search."
function showCardsMessage(text) {
    const area = document.getElementById("match-cards");
    area.innerHTML = "";
    const message = document.createElement("p");
    message.className = "hint table-message";
    message.textContent = text;
    area.appendChild(message);
}

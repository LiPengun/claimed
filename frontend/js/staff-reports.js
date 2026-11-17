/* ==========================================================
   Claimed - js/staff-reports.js
   Loaded at the bottom of staff/reports.html, AFTER js/staff-common.js.

   Shows the lost reports sent in by the public through the questionnaire
   (report.html), in the same style as the Found items table.

   WHERE THE DATA COMES FROM
   1. GET /report/get           -> every lost report (client_submitted_forms).
                                   NEEDS ADDING TO THE BACKEND (routes.js),
                                   same as GET /item/get but for ClientForm.ClientModel.
                                   Reply shape: { data: { reports: [ ...reports ] } }
   2. GET /validated/get/all    -> reports that staff have confirmed against a
                                   found item (accepted_forms). Already exists.
      Confirmed reports are copied into accepted_forms with a new id, so we
      match them back to the original report by their answers (see sameReport).

   STATUSES (same coloured labels as the Found items table)
   - Open      (grey)   waiting for a found item
   - Matched   (orange) matched to a found item, or confirmed by staff
   - Returned  (green)  confirmed and handed back to the owner

   Only reports from the logged-in person's venue are shown.
   ========================================================== */

// Every lost report at the venue. Kept here so the search and filters
// don't need to ask the backend again.
let allReports = [];

// Start everything when the page opens
loadPage();

async function loadPage() {
    // startStaffPage() (in staff-common.js) checks the login, fills the sidebar
    // and gives us the account and venue
    const page = await startStaffPage();

    // null means "not logged in" (startStaffPage is already sending them to the login page)
    if (page === null) return;

    // Ask for both lists at the same time
    const [reports, confirmed] = await Promise.all([
        getJson("/report/get", data => data.data.reports),
        getJson("/validated/get/all", data => data.allAcceptedForms)
    ]);

    // Only the reports (not found items) from accepted_forms
    const confirmedReports = (confirmed || []).filter(form => form.document_type === "client_form");

    if (reports === null && confirmed === null) {
        showTableMessage("Can't load lost reports. Make sure the server is running and open this page through localhost:8000.");
        return;
    }

    if (reports === null) {
        // The backend route isn't there yet, so we can only show confirmed reports
        showPageMessage("Only confirmed reports are shown. Open reports need the GET /report/get route in backend/router/routes.js.");
        allReports = confirmedReports.map(report => withStatus(report, report));
    } else {
        // Give every open report its status, using its confirmed copy if there is one
        allReports = reports.map(report => {
            const confirmedCopy = confirmedReports.find(form => sameReport(form, report));
            return withStatus(report, confirmedCopy);
        });
    }

    // Only this venue's reports (isFromMyVenue is in staff-common.js)
    allReports = allReports.filter(report => isFromMyVenue(report, page.account, page.venue));

    // Newest first, by the date the item was lost
    allReports.sort((a, b) => new Date(b.date) - new Date(a.date));

    showStats();
    fillCategoryFilter();
    showReports();
}

// Fetches a URL and returns part of its JSON (picked by pickData), or null if it fails
async function getJson(url, pickData) {
    try {
        const response = await fetch(url);
        if (!response.ok) return null;
        return pickData(await response.json()) || [];
    } catch (error) {
        return null;
    }
}


/* ---------------- Statuses ---------------- */

// Returns a copy of the report with reportStatus set to "open", "matched" or "returned".
// confirmedCopy is the report's copy in accepted_forms (undefined if it hasn't been confirmed).
function withStatus(report, confirmedCopy) {
    let reportStatus = "open";

    if (report.status === "returned") {
        // Set by "Mark as returned" on the item details page
        reportStatus = "returned";
    } else if (confirmedCopy) {
        // setReturned in the backend sets status to "returned" when it's handed back
        reportStatus = confirmedCopy.status === "returned" ? "returned" : "matched";
    } else if (report.matched_with_document_id !== undefined && report.matched_with_document_id !== null) {
        reportStatus = "matched";
    }

    return { ...report, reportStatus: reportStatus };
}

// Is this confirmed form a copy of this report? The copy gets a new id,
// so compare the answers that don't change instead.
function sameReport(form, report) {
    const fields = ["email", "category", "venue", "venue_location", "time", "extra_details"];
    const sameAnswers = fields.every(field => (form[field] || "") === (report[field] || ""));
    const sameDate = new Date(form.date).getTime() === new Date(report.date).getTime();
    return sameAnswers && sameDate;
}

// "open" -> "Open"
function statusText(status) {
    return status[0].toUpperCase() + status.slice(1);
}

// The colour of each status label (.status.grey/.green are in admin.css, .orange in staff.css)
function reportStatusColour(status) {
    if (status === "matched") return "orange";
    if (status === "returned") return "green";
    return "grey";
}


/* ---------------- Stat cards and filters ---------------- */

// Counts the reports for the three stat cards
function showStats() {
    const count = status => allReports.filter(report => report.reportStatus === status).length;

    document.getElementById("stat-open").textContent = count("open");
    document.getElementById("stat-matched").textContent = count("matched");
    document.getElementById("stat-returned").textContent = count("returned");
}

// Adds one option to the "All categories" dropdown for each category in the reports
function fillCategoryFilter() {
    const select = document.getElementById("filter-category");
    const categories = [];

    for (const report of allReports) {
        if (report.category && !categories.includes(report.category)) {
            categories.push(report.category);
        }
    }

    categories.sort();

    for (const category of categories) {
        const option = document.createElement("option");
        option.value = category;                        // e.g. "device"
        option.textContent = categoryLabel(category);   // e.g. "Phone / device"
        select.appendChild(option);
    }
}


/* ---------------- Table ---------------- */

// Shows the reports that match the search box and dropdowns
function showReports() {
    const table = document.getElementById("reports-table");
    const reports = getFilteredReports();

    table.innerHTML = "";   // remove the old rows

    document.getElementById("reports-count").textContent =
        "Showing " + reports.length + " of " + allReports.length + " reports";

    if (allReports.length === 0) {
        showTableMessage("No lost reports yet. They'll show here when someone fills in the report form.");
        return;
    }

    if (reports.length === 0) {
        showTableMessage("No reports match your search.");
        return;
    }

    for (const report of reports) {
        const row = document.createElement("tr");

        // Same row layout as the Found items table. Values go in below with textContent.
        row.innerHTML =
            '<td><div class="item-cell">' +
                '<span class="table-thumb"></span>' +
                '<span><span class="item-name"></span><small class="item-sub"></small></span>' +
            '</div></td>' +
            '<td class="report-category"></td>' +
            '<td class="report-location"></td>' +
            '<td class="report-date"></td>' +
            '<td><span class="status report-status"></span></td>' +
            '<td class="chevron">&rsaquo;</td>';

        // textContent (not innerHTML) so odd characters in the answers are shown safely
        row.querySelector(".table-thumb").textContent = getIcon(report);
        row.querySelector(".item-name").textContent = getName(report);
        row.querySelector(".item-sub").textContent = "Ref #" + report._id + " · " + (report.email || "No email");
        row.querySelector(".report-category").textContent = categoryLabel(report.category);
        row.querySelector(".report-location").textContent = getAnswer(report, "venue_location") || "–";
        row.querySelector(".report-date").textContent = formatDate(report.date, report.time);

        const label = row.querySelector(".report-status");
        label.textContent = statusText(report.reportStatus);
        label.classList.add(reportStatusColour(report.reportStatus));

        // Clicking anywhere on the row opens the report's details
        row.addEventListener("click", () => openDetails(report));

        table.appendChild(row);
    }
}

// Returns only the reports that match the search box and the two dropdowns
function getFilteredReports() {
    const search = document.getElementById("search").value.trim().toLowerCase();
    const category = document.getElementById("filter-category").value;
    const status = document.getElementById("filter-status").value;

    return allReports.filter(report => {
        const text = [getName(report), categoryLabel(report.category), getAnswer(report, "venue_location"),
                      report.email, report.extra_details, "#" + report._id]
            .join(" ")
            .toLowerCase();

        if (search && !text.includes(search)) return false;
        if (category && report.category !== category) return false;
        if (status && report.reportStatus !== status) return false;

        return true;
    });
}

// Puts one message across the whole table, e.g. "Loading..." or an error
function showTableMessage(text) {
    document.getElementById("reports-table").innerHTML =
        '<tr><td colspan="6" class="table-message"></td></tr>';
    document.querySelector(".table-message").textContent = text;
}

// The grey line under the page title, for warnings
function showPageMessage(text) {
    const message = document.getElementById("page-message");
    message.textContent = text;
    message.hidden = false;
}


/* ---------------- Report details pop-up ---------------- */

const modal = document.getElementById("report-modal");

// Fills the pop-up with every answer the person gave, then shows it
function openDetails(report) {
    document.getElementById("modal-title").textContent = getName(report);
    document.getElementById("modal-report-id").textContent =
        "Ref #" + report._id + " · " + statusText(report.reportStatus);

    // The answers every report has
    const details = [
        ["Category", categoryLabel(report.category)],
        ["Location lost", getAnswer(report, "venue_location")],
        ["Date lost", formatDate(report.date, report.time)],
        ["Time of day", report.time_period],
        ["Reported by", report.email]
    ];

    // Keys store their main answer in a field called just "keys"
    if (report.category === "keys") {
        details.push(["Keys", capitalise(report.keys)]);
    }

    // The category's own questions, e.g. device_brand -> "Brand".
    // "_other" fields are skipped because getAnswer already uses them when "Other" was picked.
    const prefix = report.category + "_";
    for (const field in report) {
        if (field.startsWith(prefix) && !field.endsWith("_other")) {
            const label = capitalise(field.slice(prefix.length).replace(/_/g, " "));
            details.push([label, capitalise(getAnswer(report, field))]);
        }
    }

    details.push(["Extra details", report.extra_details]);

    const list = document.getElementById("modal-details");
    list.innerHTML = "";

    for (const [term, value] of details) {
        if (!value) continue;   // skip questions that weren't answered

        const wrapper = document.createElement("div");
        const dt = document.createElement("dt");
        const dd = document.createElement("dd");
        dt.textContent = term;
        dd.textContent = value;
        wrapper.appendChild(dt);
        wrapper.appendChild(dd);
        list.appendChild(wrapper);
    }

    modal.hidden = false;
    document.getElementById("close-modal").focus();
}

function closeDetails() {
    modal.hidden = true;
}

// Close with the ×, by clicking the dark background, or with Escape
document.getElementById("close-modal").addEventListener("click", closeDetails);

modal.addEventListener("click", event => {
    if (event.target === modal) closeDetails();
});

document.addEventListener("keydown", event => {
    if (event.key === "Escape" && !modal.hidden) closeDetails();
});


/* ---------------- Search and filters ---------------- */

// Re-draw the table every time the search or a dropdown changes
document.getElementById("search").addEventListener("input", showReports);
document.getElementById("filter-category").addEventListener("change", showReports);
document.getElementById("filter-status").addEventListener("change", showReports);

/*
    STAFF REPORT SENT SCRIPT  (staff-report-sent.js)
    Used by staff-report-sent.html.

    Shows the reference number if there is one in the address, e.g.
    staff-report-sent.html?ref=FI-0001
    With no reference in the address, the line stays hidden.
*/

const reference = new URLSearchParams(window.location.search).get("ref");

if (reference) {
    // textContent (not innerHTML), so anything in the address can never run as HTML
    document.getElementById("reference").textContent = reference;
    document.getElementById("reference-line").hidden = false;
}

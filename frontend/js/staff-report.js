/*
    STAFF REPORT SCRIPT  (staff-report.js)
    Used by staff-report.html.
      1. Shows only the questions for the category the staff member picked.
      2. Sends the finished form to the backend as JSON.

    There is no photo upload yet for now until we decide how images
    will be sent
*/

"use strict";

// CHANGE THIS, im not sure which route to use here.
// The form is sent here as JSON (POST, Content-Type: application/json).
// const SUBMIT_URL = "/staff-report";
const SUBMIT_URL = "/staff/item/post";



/* 1. SHOW ONLY THE CHOSEN CATEGORY'S QUESTIONS
   Every category's questions sit in a <fieldset data-category="...">.
   The ones that aren't chosen are hidden and disabled. A disabled
   fieldset's fields are not sent, so a phone report never contains
   wallet fields.
*/
const categorySelect = document.getElementById("category");
const sections = document.querySelectorAll("fieldset[data-category]");

function showChosenCategory() {
    sections.forEach(function (section) {
        const isChosen = section.dataset.category === categorySelect.value;
        section.hidden = !isChosen;
        section.disabled = !isChosen;
    });
}

categorySelect.addEventListener("change", showChosenCategory);
showChosenCategory();   // run once when the page loads


/* 2. NO FUTURE DATES
   Sets the latest date the date picker allows to today.
*/
const dateInput = document.getElementById("date");
const now = new Date();
now.setMinutes(now.getMinutes() - now.getTimezoneOffset());   // use the local date, not UTC
dateInput.max = now.toISOString().slice(0, 10);


/* 3. SENDING THE FORM */

const form = document.getElementById("staff-form");
const errorBox = document.getElementById("form-error");

// Turns the form into { name: value } and leaves out unanswered questions.
function buildReport() {
    const report = {};
    // FormData skips disabled fieldsets, so only the chosen category's fields appear
    new FormData(form).forEach(function (value, name) {
        value = value.trim();
        if (value !== "") report[name] = value;
    });
    return report;
}

form.addEventListener("submit", async function (event) {
    event.preventDefault();          // stop the normal page-reload submit
    errorBox.hidden = true;

    const button = form.querySelector("button[type=submit]");
    button.disabled = true;          // stops double clicks while sending
    button.textContent = "Sending...";

    try {
        const response = await fetch(SUBMIT_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(buildReport())
        });
        if (!response.ok) throw new Error("Server said " + response.status);

        let reference = "";
        try { reference = (await response.json()).reference || ""; } catch (e) { }

        window.location.href = "staff-report-sent.html" +
            (reference ? "?ref=" + encodeURIComponent(reference) : "");
    } catch (error) {
        // The answers are still in the form, so nothing is lost
        errorBox.textContent = "Sorry, we couldn't send the report. Your answers are still here, please try again.";
        errorBox.hidden = false;
        button.disabled = false;
        button.textContent = "Submit found item";
    }
});


/*
    PHOTO (not added yet)
    When we decide how images are sent, the form needs:
      - a file box in staff-report.html:
            <input type="file" name="image" accept="image/jpeg,image/png,image/webp">
      - a check here that the file is JPG, PNG or WEBP and not too big
*/

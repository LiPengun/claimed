/* ==========================================================
   Claimed - js/report.js  (REPORT A LOST ITEM)
   Loaded at the bottom of report.html. Two parts:

   1. Show only the chosen category's questions and hide the others.
   2. When "Submit report" is pressed, send the answers to the
      backend as JSON (POST /report), then go to report-sent.html.
      See the big comment at the top of report.html for what the
      backend receives.
   ========================================================== */

// ---------- 1. Show just the chosen category's questions ----------

const categorySelect = document.getElementById("category");
const sections = document.querySelectorAll("fieldset[data-category]");

function showChosenCategory() {
    sections.forEach(function (section) {
        const isChosen = section.dataset.category === categorySelect.value;
        section.hidden = !isChosen;     // hide the ones that aren't chosen
        section.disabled = !isChosen;   // a disabled fieldset's fields are not submitted
    });
}

categorySelect.addEventListener("change", showChosenCategory);
showChosenCategory();   // run once when the page loads


// ---------- 2. Send the report to the backend ----------

const form = document.querySelector("form");
const errorBox = document.getElementById("form-error");

form.addEventListener("submit", async function (event) {
    event.preventDefault();   // stop the normal page-reload submit
    errorBox.hidden = true;

    // Turns every field into { name: value }. Disabled sections are skipped automatically
    const data = Object.fromEntries(new FormData(form));

    const button = form.querySelector("button[type=submit]");
    button.disabled = true;   // stops double clicks

    try {
        const response = await fetch("/report.html", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(data)
        });
        if (!response.ok) throw new Error("Server said " + response.status);
        window.location.href = "report-sent.html";
    } catch (error) {
        errorBox.textContent = "Sorry, we couldn't send your report. Please try again.";
        errorBox.hidden = false;
        button.disabled = false;
    }
});

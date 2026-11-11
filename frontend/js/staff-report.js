/*
    STAFF REPORT SCRIPT  (staff-report.js)
    Used by staff-report.html.
      1. Shows only the questions for the category the staff member picked.
      2. Checks and previews the photo.
      3. Sends the finished form (answers + photo) to the backend as multipart/form-data.

    The backend reads it with multer (see photo-upload.js): text fields in request.body,
    the photo in request.file.
*/

"use strict";

// The route in routes.js for adding a found item ("Add a newly found item").
// The form is sent here as multipart/form-data (POST).
const SUBMIT_URL = "/staff/item/post";

// Photo rules. These match photo-upload.js on the backend (JPG, PNG, WEBP, 5 MB).
const MAX_MB = 5;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];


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


/* 3. PHOTO: CHECK AND PREVIEW
   The photo is optional. If the file is the wrong type or too big it is
   cleared straight away with a message, so the backend never receives it.
   The backend checks again, this just saves the staff member waiting.
*/
const form = document.getElementById("staff-form");
const errorBox = document.getElementById("form-error");
const imageInput = document.getElementById("image");
const preview = document.getElementById("preview");
const removeButton = document.getElementById("remove-image");

function clearImage() {
    if (preview.src) URL.revokeObjectURL(preview.src);   // free the preview's memory
    imageInput.value = "";
    preview.removeAttribute("src");
    preview.hidden = true;
    removeButton.hidden = true;
}

function showImageError(message) {
    clearImage();
    errorBox.textContent = message;
    errorBox.hidden = false;
}

imageInput.addEventListener("change", function () {
    errorBox.hidden = true;
    const file = imageInput.files[0];
    if (!file) {
        clearImage();
        return;
    }

    if (!ALLOWED_TYPES.includes(file.type)) {
        showImageError("Please choose a JPG, PNG or WEBP photo.");
        return;
    }
    if (file.size > MAX_MB * 1024 * 1024) {
        showImageError("That photo is too big. The limit is " + MAX_MB + " MB.");
        return;
    }

    if (preview.src) URL.revokeObjectURL(preview.src);
    preview.src = URL.createObjectURL(file);
    preview.hidden = false;
    removeButton.hidden = false;
});

removeButton.addEventListener("click", function () {
    errorBox.hidden = true;
    clearImage();
});


/* 4. SENDING THE FORM */

// Turns the form into FormData (the answers and the photo) and leaves out
// anything unanswered, including the photo field when no photo was chosen.
function buildFormData() {
    // FormData skips disabled fieldsets, so only the chosen category's fields appear
    const data = new FormData(form);

    Array.from(data.keys()).forEach(function (name) {
        const value = data.get(name);
        const isEmptyFile = value instanceof File && value.size === 0;
        const isEmptyText = typeof value === "string" && value.trim() === "";
        if (isEmptyFile || isEmptyText) data.delete(name);
    });
    return data;
}

form.addEventListener("submit", async function (event) {
    event.preventDefault();          // stop the normal page-reload submit
    errorBox.hidden = true;

    const button = form.querySelector("button[type=submit]");
    button.disabled = true;          // stops double clicks while sending
    button.textContent = "Sending...";

    try {
        // No Content-Type header here on purpose. The browser sets
        // "multipart/form-data" itself, including the boundary the server needs.
        const response = await fetch(SUBMIT_URL, {
            method: "POST",
            body: buildFormData()
        });

        if (!response.ok) {
            // The backend sends { message: "..." } on errors. Log it for whoever is debugging.
            let message = "";
            try { message = (await response.json()).message; } catch (e) { }
            throw new Error("Server said " + response.status + (message ? ": " + message : ""));
        }

        // The backend can optionally send { reference: "..." }, which is shown on the confirmation page.
        let reference = "";
        try {
            const result = await response.json();
            if (result.reference) reference = result.reference;
        } catch (e) { }

        window.location.href = "staff-report-sent.html" +
            (reference ? "?ref=" + encodeURIComponent(reference) : "");
    } catch (error) {
        console.error(error);
        // The answers (and the photo choice) are still in the form, so nothing is lost
        errorBox.textContent = "Sorry, we couldn't send the report. Your answers are still here, please try again.";
        errorBox.hidden = false;
        button.disabled = false;
        button.textContent = "Submit found item";
    }
});

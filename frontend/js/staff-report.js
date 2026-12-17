/*
    STAFF REPORT SCRIPT  (staff-report.js)
    Used by staff-report.html (loaded AFTER js/staff-common.js, which runs the sidebar).
      1. Shows only the questions for the category the staff member picked.
      2. Checks and previews the photo.
      3. Verifies the staff login and automatically fills in the account email and registered venue.
      4. Sends the finished form (answers + photo) to the backend as multipart/form-data.

    The backend reads it with multer (see photo-upload.js): text fields in request.body,
    the photo in request.file.
*/

"use strict";

// The route in routes.js for adding a found item ("Add a newly found item").
// The form is sent here as multipart/form-data (POST).
const SUBMIT_URL = "/staff/item/post";

// Same as every other staff page: check who is logged in (not logged in -> login page)
// and fill in the sidebar's venue name, email and orange counts. See js/staff-common.js.
startStaffPage();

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

// Follow-up questions that only mean something for one answer of another question.
// They are hidden, and left out of the request, unless that answer was given.
const FOLLOW_UPS = {
    device_case_colour:     ["device_has_case", "Yes"],
    device_case_design:     ["device_has_case", "Yes"],
    headphones_case_colour: ["headphones_has_case", "Yes"],
    id_holder_description:  ["id_in_holder", "Yes"]
};

// True if this field should NOT be sent because the question it belongs to
// was answered differently:
//   - an "..._other" box only counts when its dropdown is "Other"
//   - a follow-up only counts when its FOLLOW_UPS answer was given
// answerOf(name) returns the current answer for another field.
// (The same function is in report.js and staff-report.js. Keep them identical.)
function isLeftover(name, answerOf) {
    if (name.endsWith("_other")) {
        return answerOf(name.slice(0, -"_other".length)) !== "Other";
    }
    if (FOLLOW_UPS[name]) {
        return answerOf(FOLLOW_UPS[name][0]) !== FOLLOW_UPS[name][1];
    }
    return false;
}


// Show conditional questions only when they apply:
//   - an "If other..." box only while its dropdown is "Other"
//     (venue_location_other belongs to the venue_location dropdown, and so on)
//   - an "If yes..." question only while its dropdown is "Yes" (see FOLLOW_UPS)
// Hidden questions are also cleared, so a leftover answer can't be sent.
const otherInputs = document.querySelectorAll('input[name$="_other"]');

function setVisible(field, show) {
    // style.display (not the hidden attribute) so the page's CSS can't override it
    field.closest("label").style.display = show ? "" : "none";
    if (!show) field.value = "";
}

function updateConditionalQuestions() {
    otherInputs.forEach(function (input) {
        const dropdownName = input.name.slice(0, -"_other".length);
        const dropdown = document.querySelector('select[name="' + dropdownName + '"]');
        setVisible(input, !!dropdown && dropdown.value === "Other");
    });

    Object.keys(FOLLOW_UPS).forEach(function (name) {
        const field = document.querySelector('[name="' + name + '"]');
        if (!field) return;
        const dropdown = document.querySelector('select[name="' + FOLLOW_UPS[name][0] + '"]');
        setVisible(field, !!dropdown && dropdown.value === FOLLOW_UPS[name][1]);
    });
}

document.addEventListener("change", function (event) {
    if (event.target.matches("select")) updateConditionalQuestions();
});
updateConditionalQuestions();   // run once when the page loads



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


/* 4. STAFF ACCOUNT AND VENUE */

let staffAccount = null;

async function loadStaffDetails() {
    try {
        // Check whether the staff member is currently logged in.
        const response = await fetch("/api/auth/me");

        if (response.status === 401) {
            window.location.replace("../staff-login.html");
            return;
        }

        if (!response.ok) {
            throw new Error("Could not verify the staff account.");
        }

        const result = await response.json();
        const account = result.account;

        // Both staff members and administrators can report found items.
        if (!account || !["staff", "admin"].includes(account.role)) {
            window.location.replace("../staff-login.html");
            return;
        }

        if (!account.email || !account.venueId) {
            throw new Error("Staff account details are missing.");
        }

        // Get the registered venue belonging to the logged-in account.
        const venueResponse = await fetch(
            "/api/venues/" + encodeURIComponent(account.venueId)
        );

        if (!venueResponse.ok) {
            throw new Error("Could not retrieve the staff member's venue.");
        }

        const venue = await venueResponse.json();

        if (!venue.name) {
            throw new Error("Venue details are missing.");
        }

        // Automatically fill in the email and venue so the staff
        // member does not need to enter these details manually.
        document.getElementById("staff-email").value = account.email;
        document.getElementById("staff-venue").value = venue.name;

        staffAccount = account;

        // Display the form only after the account has been verified.
        form.style.display = "";

    } catch (error) {
        console.error("Could not load staff details:", error);

        // Keep the form hidden if the account cannot be verified.
        const message = document.createElement("p");
        message.setAttribute("role", "alert");
        message.textContent =
            "Could not verify your staff account. Please refresh the page and try again.";

        form.before(message);
    }
}

loadStaffDetails();


/* 5. SENDING THE FORM */

// Turns the form into FormData (the answers and the photo) and leaves out
// anything unanswered, including the photo field when no photo was chosen,
// and any answer that no longer applies (see isLeftover).
function buildFormData() {
    // FormData skips disabled fieldsets, so only the chosen category's fields appear
    const data = new FormData(form);
    const toRemove = [];

    Array.from(data.keys()).forEach(function (name) {
        const value = data.get(name);
        const isEmptyFile = value instanceof File && value.size === 0;
        const isEmptyText = typeof value === "string" && value.trim() === "";
        const stale = isLeftover(name, function (other) { return data.get(other); });
        if (isEmptyFile || isEmptyText || stale) toRemove.push(name);
    });
    toRemove.forEach(function (name) { data.delete(name); });

    // Use the venue ID from the logged-in staff account so the
    // found item is associated with the staff member's registered venue.
    data.set("venueId", staffAccount.venueId);

    return data;
}

form.addEventListener("submit", async function (event) {
    event.preventDefault();          // stop the normal page-reload submit
    errorBox.hidden = true;
    // Prevent the form from being submitted before the
    // logged-in staff account has been successfully verified.
    if (!staffAccount) {
        return;
    }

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

        // Read the reference number returned by the backend
        // after the found item has been successfully saved.
        let reference = "";

        try {
            const result = await response.json();

            // Convert the reference to a string so that reference
            // number 0 is also displayed on the confirmation page.
            if (result.ref_number !== undefined && result.ref_number !== null) {
                reference = String(result.ref_number);
            }
        } catch (error) {
            console.error("Could not read the report reference:", error);
        }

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

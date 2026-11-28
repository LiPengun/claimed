/*
    Claimed - Report a Lost Item

    This JavaScript file:
    1. Shows questions for the selected item category.
    2. Automatically identifies a venue from its QR code.
    3. Checks and previews the optional photo.
    4. Sends the completed report (answers + photo) to the backend
       as multipart/form-data.
*/


// ==========================================================
// 1. SHOW QUESTIONS FOR THE SELECTED CATEGORY
// ==========================================================

// Get the category dropdown and all category question sections.
const categorySelect = document.getElementById("category");
const sections = document.querySelectorAll("fieldset[data-category]");

// Show only the questions for the selected category.
function showChosenCategory() {
    sections.forEach(function (section) {

        // Check if this section matches the selected category.
        const isChosen = section.dataset.category === categorySelect.value;

        // Hide questions belonging to other categories.
        section.hidden = !isChosen;

        // Disabled fields will not be submitted.
        section.disabled = !isChosen;
    });
}

// Update the questions when the category changes.
categorySelect.addEventListener("change", showChosenCategory);

// Set the correct questions when the page first loads.
showChosenCategory();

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



// ==========================================================
// 2. READ THE VENUE ID FROM THE QR CODE URL
// ==========================================================

// Example:
// report.html?venueId=585d6502-e2ea-4e4d-afe0-cf39349a9842

// Read the URL parameters.
const urlParams = new URLSearchParams(window.location.search);

// Get the venue ID, if one was provided.
const venueId = urlParams.get("venueId");

// Find the venue dropdown in report.html.
const venueSelect = document.querySelector('select[name="venue"]');

// A QR-based venue must be verified before submitting.
let venueVerified = !venueId;

/*
    Store the registered venues loaded from MongoDB.

    We need both the venue name and its unique ID
    so manually submitted reports can be linked
    to the correct venue.
*/
let registeredVenues = [];



/*
    Load all registered venues when the customer
    opens the reporting form without a QR code.

    The backend gets the venues from MongoDB,
    so we no longer depend on hardcoded sample venues.
*/

if (!venueId && venueSelect) {

    // Remove the sample venues and show a loading message.
    venueSelect.innerHTML =
        '<option value="">Loading venues...</option>';

    // Get the registered venues from our backend.
    fetch("/api/venues")

        .then(function (response) {

            // Check whether the request succeeded.
            if (!response.ok) {
                throw new Error("Could not retrieve venues");
            }

            return response.json();
        })

        .then(function (data) {
            // Keep the venue details returned by MongoDB.
            registeredVenues = data.venues;

            // Clear the dropdown.
            venueSelect.innerHTML = "";

            // Add the default option.
            const defaultOption = document.createElement("option");
            defaultOption.value = "";
            defaultOption.textContent = "Choose a venue";
            venueSelect.appendChild(defaultOption);

            // Add each registered venue from MongoDB.
            data.venues.forEach(function (venue) {

                const option = document.createElement("option");

                // Use the unique venue ID so venues with the same name
                // can still be selected separately.
                option.value = venue.id;
                option.textContent = venue.name + " - " + venue.address;

                venueSelect.appendChild(option);
            });
        })

        .catch(function (error) {

            // Log the error for debugging.
            console.error("Could not load venues:", error);

            // Show an error instead of outdated sample venues.
            venueSelect.innerHTML =
                '<option value="">Could not load venues</option>';
        });
}


// ==========================================================
// 3. AUTOMATICALLY LOAD THE VENUE FROM MONGODB
// ==========================================================

if (venueId) {

    // Make sure the venue dropdown exists.
    if (!venueSelect) {
        console.error("Venue dropdown not found");
        venueVerified = false;

    } else {

        // Stop the customer from changing the venue.
        venueSelect.disabled = true;

        // Show a loading message.
        venueSelect.innerHTML =
            '<option value="">Loading venue...</option>';

        // Ask the backend for the venue details.
        fetch("/api/venues/" + encodeURIComponent(venueId))

            .then(function (response) {

                // Reject an invalid venue ID.
                if (!response.ok) {
                    throw new Error("Venue not found");
                }

                // Convert the response to JavaScript data.
                return response.json();
            })

            .then(function (venue) {

                // Remove the old dropdown options.
                venueSelect.innerHTML = "";

                // Create an option for the registered venue.
                const option = document.createElement("option");

                option.value = venue.name;
                option.textContent = venue.name;

                // Display the venue's name.
                venueSelect.appendChild(option);

                // Keep the dropdown locked.
                venueSelect.disabled = true;

                // The venue has been verified.
                venueVerified = true;
            })

            .catch(function (error) {

                // Log the error for debugging.
                console.error("Could not load venue:", error);

                // Display an error in the dropdown.
                venueSelect.innerHTML =
                    '<option value="">Could not load venue</option>';

                venueVerified = false;
            });
    }
}


// ==========================================================
// 4. PHOTO: CHECK AND PREVIEW
// ==========================================================

// The photo is optional. If the file is the wrong type or too big it is
// cleared straight away with a message, so the backend never receives it.
// The backend checks again, this just saves the customer waiting.

// Photo rules. These match photo-upload.js on the backend (JPG, PNG, WEBP, 5 MB).
const MAX_MB = 5;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

// The route in the Express backend that receives a lost-item report
// (multipart/form-data, POST).
const SUBMIT_URL = "/client/item/post";

// Find the form and error message.
const form = document.querySelector("form");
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


// ==========================================================
// 5. SUBMIT THE CUSTOMER'S LOST ITEM REPORT
// ==========================================================

// Run when the customer clicks Submit report.
form.addEventListener("submit", async function (event) {

    // Stop the normal browser form submission.
    event.preventDefault();

    // Hide previous error messages.
    errorBox.hidden = true;

    // Do not submit if the QR code's venue is not verified.
    if (!venueVerified) {
        errorBox.textContent =
            "Could not verify this venue. Please reload the page.";

        errorBox.hidden = false;
        return;
    }

    // Collect the customer's answers and photo. FormData skips disabled
    // fields (other categories, and the locked QR venue), so the venue is
    // added by hand below.
    const data = new FormData(form);

    // A plain copy of the answers, used only to look up other answers in isLeftover.
    const answers = Object.fromEntries(new FormData(form));

    // Leave out unanswered questions (including the photo when none was chosen)
    // and answers that no longer apply (see isLeftover), so the backend only gets real data.
    Array.from(data.keys()).forEach(function (name) {
        const value = data.get(name);
        const isEmptyFile = value instanceof File && value.size === 0;
        const isEmptyText = typeof value === "string" && value.trim() === "";
        const stale = isLeftover(name, function (other) { return answers[other]; });
        if (isEmptyFile || isEmptyText || stale) data.delete(name);
    });

    /*
        Attach the correct venue ID to the report.

        QR code: use the venue ID from the URL.
        Manual selection: find the selected venue's ID
        using the list we retrieved from MongoDB.
    */

    if (venueId && venueSelect) {

        // QR code submission:
        // The venue is already verified and locked.
        data.set("venue", venueSelect.value);
        data.set("venueId", venueId);

    } else if (venueSelect) {

        // Manual submission:
        // Find the registered venue selected by the customer.
        // Find the venue using its unique ID, not its name.
        const selectedVenue = registeredVenues.find(function (venue) {
            return venue.id === venueSelect.value;
        });

        // Prevent submitting if the selected venue cannot be found.
        if (!selectedVenue) {
            errorBox.textContent =
                "Please select a valid registered venue.";
            errorBox.hidden = false;
            return;
        }

        // Include the unique ID of the venue selected by the customer.
        // This allows us to identify venues even if they have the same name.
        data.set("venueId", selectedVenue.id);

        // Send the actual venue name instead of the dropdown value,
        // because the dropdown now uses the venue's unique ID.
        data.set("venue", selectedVenue.name);
    }


    // Find the submit button.
    const button = form.querySelector("button[type=submit]");

    // Prevent double submissions.
    button.disabled = true;

    try {

        // Send the report to our Express backend. No Content-Type header on purpose:
        // the browser sets "multipart/form-data" itself, including the boundary.
        const response = await fetch(SUBMIT_URL, {
            method: "POST",
            body: data
        });

        // Check whether the backend accepted the report.
        if (!response.ok) {
            throw new Error("Server said " + response.status);
        }

        // Go to the success page.
        window.location.href = "report-sent.html";

    } catch (error) {

        // Log the problem for debugging.
        console.error("Report submission failed:", error);

        // Display an error message.
        errorBox.textContent =
            "Sorry, we couldn't send your report. Please try again.";

        errorBox.hidden = false;

        // Allow the customer to retry.
        button.disabled = false;
    }
});
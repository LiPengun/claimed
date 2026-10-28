
/*
    Claimed - Report a Lost Item

    This JavaScript file:
    1. Shows questions for the selected item category.
    2. Automatically identifies a venue from its QR code.
    3. Sends the completed report to the backend.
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
            // Keep the venue IDs and names returned by MongoDB.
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

                option.value = venue.name;
                option.textContent = venue.name;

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
// 4. SUBMIT THE CUSTOMER'S LOST ITEM REPORT
// ==========================================================

// Find the form and error message.
const form = document.querySelector("form");
const errorBox = document.getElementById("form-error");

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

    // Collect the customer's answers.
    const data = Object.fromEntries(new FormData(form));
    
    /*
        Attach the correct venue ID to the report.

        QR code: use the venue ID from the URL.
        Manual selection: find the selected venue's ID
        using the list we retrieved from MongoDB.
    */

    if (venueId && venueSelect) {

        // QR code submission:
        // The venue is already verified and locked.
        data.venue = venueSelect.value;
        data.venueId = venueId;

    } else if (venueSelect) {

        // Manual submission:
        // Find the registered venue selected by the customer.
        const selectedVenue = registeredVenues.find(function (venue) {
            return venue.name === venueSelect.value;
        });

        // Prevent submitting if the selected venue cannot be found.
        if (!selectedVenue) {
            errorBox.textContent =
                "Please select a valid registered venue.";
            errorBox.hidden = false;
            return;
        }

        // Include the registered venue's unique ID.
        data.venueId = selectedVenue.id;
    }


    // Find the submit button.
    const button = form.querySelector("button[type=submit]");

    // Prevent double submissions.
    button.disabled = true;

    try {

        // Send the report to our Express backend.
        const response = await fetch("/report.html", {
            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            // Convert the form answers into JSON.
            body: JSON.stringify(data)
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

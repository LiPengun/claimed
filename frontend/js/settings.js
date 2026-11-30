
/* ==========================================================
   CLAIMED - SETTINGS
   File: frontend/js/settings.js

   PURPOSE:
   This file controls the Settings page for admins.

   It allows an admin to:
   1. View their registered venue's information.
   2. Edit and save their venue details.
   3. View their venue's unique QR code.
   4. Download the QR code.
   5. Print the QR code.
   6. Log out.

   BACKEND ENDPOINTS USED:

   GET  /api/auth/me
        Checks which account is currently logged in.

   GET  /api/venue
        Gets the venue belonging to the logged-in account.

   PATCH /api/venue
        Updates the logged-in admin's venue information.

   GET  /api/venues/:id/qr
        Generates the venue's QR code.

   GET  /api/venues/:id/qr/download
        Downloads the QR code as a PNG image.

   POST /api/auth/logout
        Logs the current account out.

   IMPORTANT:
   We never ask the admin to enter their venue ID.

   The backend identifies their venue through their
   logged-in account.

   The backend must also enforce permissions, because
   frontend checks alone cannot protect venue data.
   ========================================================== */


// Stores the venue ID after loading the venue from MongoDB.
//
// We need this ID when requesting the correct QR code.
let currentVenueId = null;


// Stores the QR code image after receiving it from the backend.
//
// This will be useful when printing the QR code.
let currentQRCode = null;


// Start loading the page.
loadVenueSettings();


/* ==========================================================
   FUNCTION: loadVenueSettings()

   This runs when the page first opens.

   First, we check who is logged in.

   If nobody is logged in, we redirect them to the login page.

   If someone is logged in but is not an admin, we also
   redirect them.

   Only after confirming the admin account do we request
   the venue details.
   ========================================================== */

async function loadVenueSettings() {

    try {

        // Ask the backend which account is logged in.
        const response = await fetch("/api/auth/me");

        // A 401 response means there is no valid login session.
        if (response.status === 401) {
            window.location.href = "../staff-login.html";
            return;
        }

        // If the request failed, show an error.
        if (!response.ok) {
            showSaveMessage("Could not verify your login.", true);
            return;
        }

        // Convert the JSON response into a JavaScript object.
        const result = await response.json();

        // The backend returns the logged-in account here.
        const account = result.account;

        // Only venue administrators should use this page.
        if (!account || account.role !== "admin") {
            window.location.href = "../staff-login.html";
            return;
        }

        // Display the admin's email in the sidebar.
        document.getElementById("user-email").textContent =
            account.email;

        // Display the first letter of their email as an avatar.
        document.getElementById("user-initials").textContent =
            account.email.charAt(0).toUpperCase();

        // Now that authentication succeeded, load the venue.
        await loadVenueDetails();

    } catch (error) {

        console.error("Error checking login:", error);

        showSaveMessage(
            "Could not connect to the server. Please try again.",
            true
        );
    }
}


/* ==========================================================
   FUNCTION: loadVenueDetails()

   This gets the venue information from MongoDB.

   GET /api/venue uses the logged-in account to identify
   which venue belongs to the admin.

   For example, the backend may return:

   {
       "success": true,
       "venue": {
           "id": "unique-venue-id",
           "name": "Claimed Test Venue",
           "type": "Stadium",
           "address": "1 Test Street",
           "city": "Maynooth",
           "eircode": "",
           "phone": ""
       }
   }

   We then fill the HTML form with these values.
   ========================================================== */

async function loadVenueDetails() {

    try {

        // Request the current admin's venue details.
        const response = await fetch("/api/venue");

        if (!response.ok) {
            throw new Error("Could not retrieve venue details.");
        }

        // Read the JSON returned by the backend.
        const result = await response.json();

        const venue = result.venue;

        // Make sure the backend returned a valid venue.
        if (!venue || !venue.id) {
            throw new Error("Venue information is missing.");
        }

        // Save the unique venue ID for the QR code request.
        currentVenueId = venue.id;

        // Update the sidebar with the venue name.
        document.getElementById("venue-name").textContent =
            venue.name;

        // Display the first letter of the venue name.
        document.getElementById("venue-initial").textContent =
            venue.name.charAt(0).toUpperCase();

        // Fill each input field with its MongoDB value.
        document.getElementById("venue-name-input").value =
            venue.name || "";

        document.getElementById("venue-type").value =
            venue.type || "";

        document.getElementById("venue-address").value =
            venue.address || "";

        document.getElementById("venue-city").value =
            venue.city || "";

        document.getElementById("venue-eircode").value =
            venue.eircode || "";

        document.getElementById("venue-phone").value =
            venue.phone || "";

        // Display the venue's saved contact email.
        // Older venues may not have a contact email yet,
        // so leave the input empty if no address is saved.
        document.getElementById("venue-contact-email").value =
            venue.contactEmail || "";

        // Item retention dropdown. Venues that haven't chosen one yet use 90 days.
        document.getElementById("retention-days").value =
            String(venue.retentionDays || 90);

        // Once we know the venue ID, load its QR code.
        await loadQRCode();

    } catch (error) {

        console.error("Error loading venue:", error);

        showSaveMessage(
            "Could not load your venue details.",
            true
        );

        document.getElementById("qr-message").textContent =
            "QR code unavailable because the venue could not be loaded.";
    }
}


/* ==========================================================
   FUNCTION: loadQRCode()

   Every venue has its own unique ID.

   Our backend already generates QR codes using:

       GET /api/venues/:id/qr

   The QR code contains a link to the customer report form.

   Example:

       http://localhost:8000/report.html?venueId=123

   When the customer scans this code, the reporting form
   automatically selects the correct venue.

   The backend returns the QR image as a Base64 data URL.

   We place that URL into the src of the HTML image element.
   ========================================================== */

async function loadQRCode() {

    // We cannot request a venue QR code without its ID.
    if (!currentVenueId) {
        return;
    }

    try {

        // Build the URL using the registered venue ID.
        const url =
            "/api/venues/" +
            encodeURIComponent(currentVenueId) +
            "/qr";

        // Request the QR code from the backend.
        const response = await fetch(url);

        if (!response.ok) {
            throw new Error("Could not generate QR code.");
        }

        // Convert the response to a JavaScript object.
        const result = await response.json();

        // Our backend returns the QR image in qrCode.
        if (!result.qrCode) {
            throw new Error("QR code image was not returned.");
        }

        // Save the image for later printing.
        currentQRCode = result.qrCode;

        // Find the image element in settings.html.
        const qrImage = document.getElementById("venue-qr");

        // Set the image source to the generated QR code.
        qrImage.src = currentQRCode;

        // Make the QR image visible.
        qrImage.style.display = "inline-block";

        // Hide the loading message.
        document.getElementById("qr-message").textContent = "";

        // Enable the buttons now that the QR code is ready.
        document.getElementById("download-qr").disabled = false;

        document.getElementById("print-qr").disabled = false;

    } catch (error) {

        console.error("Error loading QR code:", error);

        document.getElementById("qr-message").textContent =
            "Could not load your venue QR code.";
    }
}


/* ==========================================================
   SAVE VENUE DETAILS

   This code runs when the admin clicks "Save changes".

   We prevent the form from refreshing the page.

   We then:
   1. Read the values from the input fields.
   2. Put them into a JavaScript object.
   3. Convert that object to JSON.
   4. Send it to PATCH /api/venue.
   5. Display a success or error message.

   The backend is responsible for validating the changes
   and updating the correct venue in MongoDB.
   ========================================================== */

document.getElementById("venue-form").addEventListener(
    "submit",
    async function (event) {

        // Stop the browser from submitting the form normally.
        event.preventDefault();

        // Find the Save button.
        const saveButton = document.getElementById("save-button");

        // Disable it while saving to prevent repeated clicks.
        saveButton.disabled = true;
        saveButton.textContent = "Saving...";

        // Read the values currently entered in the form.
        const updatedVenue = {

            name: document.getElementById("venue-name-input").value.trim(),

            type: document.getElementById("venue-type").value.trim(),

            address: document.getElementById("venue-address").value.trim(),

            city: document.getElementById("venue-city").value.trim(),

            eircode: document.getElementById("venue-eircode").value.trim(),

            phone: document.getElementById("venue-phone").value.trim(),

            // Include the venue's contact email in the updated details
            // so the backend can validate and save it to the database.
            contactEmail: document.getElementById("venue-contact-email").value.trim()
        };

        try {

            // Send the updated information to the backend.
            const response = await fetch("/api/venue", {

                // PATCH means we are updating an existing resource.
                method: "PATCH",

                // Tell the backend that we are sending JSON.
                headers: {
                    "Content-Type": "application/json"
                },

                // Convert the JavaScript object into JSON text.
                body: JSON.stringify(updatedVenue)
            });

            // Check whether the backend accepted the update.
            if (!response.ok) {
                throw new Error("Could not save venue changes.");
            }

            // The update succeeded.
            showSaveMessage(
                "Venue details updated successfully.",
                false
            );

            // Reload the details so the form and sidebar
            // display the latest information from MongoDB.
            await loadVenueDetails();

        } catch (error) {

            console.error("Error saving venue:", error);

            showSaveMessage(
                "Could not save your changes. Please try again.",
                true
            );

        } finally {

            // Re-enable the Save button whether saving
            // succeeded or failed.
            saveButton.disabled = false;
            saveButton.textContent = "Save changes";
        }
    }
);


/* ==========================================================
   SAVE ITEM RETENTION

   When the admin clicks Save in the Item retention card:
   1. Read the number of days from the dropdown.
   2. Send it to PATCH /api/venue as { retentionDays: 90 }.
   3. Show "Saved" or an error message under the card.
   ========================================================== */

document.getElementById("retention-form").addEventListener(
    "submit",
    async function (event) {

        // Stop the page reloading
        event.preventDefault();

        const button = document.getElementById("retention-button");
        const message = document.getElementById("retention-message");

        button.disabled = true;
        button.textContent = "Saving...";

        // The dropdown value is text ("90"), so turn it into a number
        const days = Number(document.getElementById("retention-days").value);

        try {

            const response = await fetch("/api/venue", {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ retentionDays: days })
            });

            if (!response.ok) {
                throw new Error("Could not save item retention.");
            }

            message.textContent = "Item retention saved.";
            message.style.color = "#15803d";   // green

        } catch (error) {

            console.error("Error saving item retention:", error);

            message.textContent = "Could not save item retention. Please try again.";
            message.style.color = "#b91c1c";   // red

        } finally {

            button.disabled = false;
            button.textContent = "Save";
        }
    }
);


/* ==========================================================
   FUNCTION: showSaveMessage()

   Displays feedback below the Save button.

   message:
       The text we want to display.

   isError:
       true  = display an error message in red.
       false = display a success message in green.
   ========================================================== */

function showSaveMessage(message, isError) {

    const messageElement =
        document.getElementById("save-message");

    messageElement.textContent = message;

    messageElement.style.color =
        isError ? "#b91c1c" : "#15803d";
}


/* ==========================================================
   DOWNLOAD QR CODE

   The backend already provides:

       GET /api/venues/:id/qr/download

   This endpoint returns a PNG image.

   We create a temporary link pointing to that endpoint
   and click it programmatically.

   This allows the admin to download their QR code.
   ========================================================== */

document.getElementById("download-qr").addEventListener(
    "click",
    function () {

        // Make sure a venue has been loaded.
        if (!currentVenueId || !currentQRCode) {
            return;
        }

        // Build the download URL for the correct venue.
        const downloadUrl =
            "/api/venues/" +
            encodeURIComponent(currentVenueId) +
            "/qr/download";

        // Create a temporary HTML link.
        const link = document.createElement("a");

        // Set the link destination.
        link.href = downloadUrl;

        // Add the link temporarily to the page.
        document.body.appendChild(link);

        // Simulate clicking the link to start the download.
        link.click();

        // Remove the temporary link afterwards.
        link.remove();
    }
);


/* ==========================================================
   PRINT QR CODE

   When the admin clicks Print:

   1. We open a new browser window.
   2. Display the venue's QR code in that window.
   3. Include the venue name above it.
   4. Open the browser's print dialog.

   The admin can then print the QR code or save it as a PDF.
   ========================================================== */

document.getElementById("print-qr").addEventListener(
    "click",
    function () {

        // Do not print if the QR code has not loaded.
        if (!currentQRCode) {
            return;
        }

        // Get the venue name from the sidebar.
        const venueName =
            document.getElementById("venue-name").textContent;

        // Open a separate window for printing.
        const printWindow = window.open("", "_blank");

        // Some browsers block pop-up windows.
        if (!printWindow) {
            alert("Please allow pop-ups to print the QR code.");
            return;
        }

        // Build a simple print-friendly HTML page.
        // We use DOM methods for the venue name so it is
        // treated as text rather than executable HTML.
        const documentForPrint = printWindow.document;

        documentForPrint.title = "Venue QR Code";

        const heading = documentForPrint.createElement("h1");
        heading.textContent = venueName;

        const description = documentForPrint.createElement("p");
        description.textContent =
            "Scan this QR code to report a lost item.";

        const image = documentForPrint.createElement("img");
        image.src = currentQRCode;
        image.alt = "Venue QR code";
        image.style.width = "300px";
        image.style.height = "300px";

        documentForPrint.body.style.textAlign = "center";
        documentForPrint.body.style.fontFamily = "Arial, sans-serif";
        documentForPrint.body.style.padding = "40px";

        documentForPrint.body.appendChild(heading);
        documentForPrint.body.appendChild(description);
        documentForPrint.body.appendChild(image);

        // Wait until the QR image has loaded before printing.
        image.onload = function () {
            printWindow.focus();
            printWindow.print();
        };
    }
);


/* ==========================================================
   LOG OUT

   This uses the same logout endpoint as the dashboard.

   When clicked:
   1. Send POST /api/auth/logout.
   2. The backend ends the login session.
   3. Redirect the browser to the login page.
   ========================================================== */

document.getElementById("logout-button").addEventListener(
    "click",
    async function () {

        try {

            await fetch("/api/auth/logout", {
                method: "POST"
            });

        } catch (error) {

            console.error("Logout request failed:", error);
        }

        // Return to the login page.
        window.location.href = "../staff-login.html";
    }
);


/* ==========================================================
   SCROLL DOWN TO THE QR CODE (only when coming from the dashboard)

   The dashboard's "View or download" link opens this page as
   settings.html#qr-code.
   1. If the address ends in #qr-code, scroll to the bottom of the
      page, then take #qr-code off the address.
   2. Because it's gone from the address, refreshing the page
      starts back at the top instead of scrolling down again.
   ========================================================== */

// Stop the browser remembering where you were on refresh, so a refresh always starts at the top
history.scrollRestoration = "manual";

if (window.location.hash === "#qr-code") {
    // Remove "#qr-code" from the address bar (the page doesn't reload)
    history.replaceState(null, "", window.location.pathname);

    scrollToBottom();

    // The QR picture loads a moment later and makes the page longer,
    // so scroll down again once it has loaded
    document.getElementById("venue-qr").addEventListener("load", scrollToBottom);
} else {
    window.scrollTo(0, 0);
}

// Scrolls all the way down to the bottom of the page
function scrollToBottom() {
    window.scrollTo(0, document.body.scrollHeight);
}

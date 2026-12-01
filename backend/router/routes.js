
/*
    URL ROUTING

    This file handles the different URLs used by Claimed.

    Each route connects a URL to the correct controller
    or function in the backend.
*/

// Import Express to create the router.
const express = require("express");

// Used to locate uploaded photographs on the server.
const path = require("path");

// Import authentication controllers and routes.
const handleAuth = require("../auth/auth-routes");

// Import the QR code generator.
const venueQR = require("../qr/venue-qr");

// Import the Venue model to find venues in MongoDB.
const Venue = require("../database/schema/venue-schema");

// Import the found items model (used by GET /item/get below).
const StaffForm = require("../database/schema/staff-form-schema");

// Import the lost reports model (used by GET /report/get below).
const ClientForm = require("../database/schema/client-form-schema");

// Import the Contact model so we can save messages
// sent through the Contact Us form.
const Contact = require("../database/schema/contact-schema");

// Emails a venue's reply to someone who used the Contact Us form.
const { sendContactReply } = require("../auth/email-service");



// Login check for staff-only routes, and the "only my venue" filter.
const { requireLogin, venueQuery } = require("../auth/require-login");

// Matching code (used by GET /staff/matches below).
const matchingControllers = require("../controllers/matching-controllers");


// Handles photos uploaded with the staff found-item form.
const upload = require("../uploads/photo-upload");
// Import controllers for staff, customers and general pages.
const staffFormControllers = require("../controllers/staff-form-controllers");
const generalControllers = require("../controllers/general-controllers");
const clientFormControllers = require("../controllers/client-form-controllers");
const acceptedFormControlers = require("../controllers/accept-form-controllers");
const expireFormControllers = require("../controllers/expire-form-controllers");

// Create the Express router.
const router = express.Router();


// ==========================================================
// 1. GENERAL ROUTES
// ==========================================================

// Display the homepage.
router.route("/").get(generalControllers.getHome);

// Receives messages sent from the Contact Us form.
router.post("/api/contact", async (request, response) => {
    try {
        // Get the details that the user entered in the form.
        const { name, email, message, venueId } = request.body || {};

        // Check that all three fields contain text.
        if (
            typeof name !== "string" || !name.trim() ||
            typeof email !== "string" || !email.trim() ||
            typeof message !== "string" || !message.trim()
        ) {
            return response.status(400).json({
                message: "Please fill in all fields."
            });
        }

        // Check that the details are not too long.
        if (name.length > 100 || email.length > 254 || message.length > 2000) {
            return response.status(400).json({
                message: "One or more fields are too long."
            });
        }

        // Check that the email has a basic valid format.
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
            return response.status(400).json({
                message: "Please enter a valid email address."
            });
        }

        // Check the venue they picked really exists.
        // The message goes to that venue's staff, so it needs a real venue.
        const venue = typeof venueId === "string" ? await Venue.findOne({ id: venueId }) : null;

        if (!venue) {
            return response.status(400).json({
                message: "Please choose a venue."
            });
        }

        // Save the contact message in MongoDB.
        await Contact.ContactModel.create({
            name: name.trim(),
            email: email.trim(),
            message: message.trim(),
            venueId: venue.id,
            venue: venue.name
        });

        // Tell the frontend that the message was saved.
        return response.status(201).json({
            message: "Your message has been received."
        });

    } catch (error) {
        // If something goes wrong, show the error in the server terminal.
        console.error("Error saving contact message:", error);

        // Tell the frontend that the message could not be saved.
        return response.status(500).json({
            message: "Could not send your message. Please try again."
        });
    }
});


/*
    CONTACT MESSAGES FOR THE VENUE  (used by staff/messages.html)

    GET    /api/contact            -> all messages sent to the logged-in person's venue, newest first
    POST   /api/contact/:id/reply  -> saves a reply and emails it to the person. Needs JSON: { "reply": "..." }
    DELETE /api/contact/:id        -> deletes a message (e.g. spam)

    Staff and admins can use these, but only for their own venue's messages.
    The venueId in each search makes sure of that.
*/

// Get all messages for this venue.
router.get("/api/contact", requireLogin, async (request, response) => {
    try {
        const messages = await Contact.ContactModel
            .find({ venueId: request.account.venueId })
            .sort({ created_on: -1 }); // newest first

        return response.status(200).json({
            messages: messages
        });
    } catch (error) {
        console.error("Error getting contact messages:", error);
        return response.status(500).json({
            message: "Could not get messages"
        });
    }
});

// Reply to one message.
router.post("/api/contact/:id/reply", requireLogin, async (request, response) => {
    try {
        const reply = (request.body || {}).reply;

        // The reply needs some text, and not too much
        if (typeof reply !== "string" || !reply.trim()) {
            return response.status(400).json({
                message: "Please write a reply."
            });
        }
        if (reply.length > 2000) {
            return response.status(400).json({
                message: "Your reply is too long."
            });
        }

        // Find the message. Searching by venueId too means you can't reply to another venue's messages.
        const contact = await Contact.ContactModel.findOne({
            _id: request.params.id,
            venueId: request.account.venueId
        });

        if (!contact) {
            return response.status(404).json({
                message: "Message not found"
            });
        }

        // Try to email the reply. In development (NODE_ENV=development) or with no
        // email key set up we skip it, the same as the password reset emails do.
        let emailed = false;
        if (process.env.NODE_ENV !== "development" && process.env.RESEND_API_KEY) {
            try {
                await sendContactReply(contact, reply.trim(), request.account.email);
                emailed = true;
            } catch (error) {
                console.error("Could not email the reply:", error.message);
            }
        }

        // Save the reply either way, so the venue can see what was said
        contact.replied = true;
        contact.reply = reply.trim();
        contact.replied_by = request.account.email;
        contact.replied_on = new Date();
        contact.reply_emailed = emailed;
        await contact.save();

        return response.status(200).json({
            message: contact,
            emailed: emailed
        });
    } catch (error) {
        // A badly formed id also ends up here.
        console.error("Error replying to message:", error);
        return response.status(500).json({
            message: "Could not save the reply"
        });
    }
});

// Delete one message.
router.delete("/api/contact/:id", requireLogin, async (request, response) => {
    try {
        const deleted = await Contact.ContactModel.findOneAndDelete({
            _id: request.params.id,
            venueId: request.account.venueId
        });

        if (!deleted) {
            return response.status(404).json({
                message: "Message not found"
            });
        }

        return response.status(200).json({
            message: "Message deleted"
        });
    } catch (error) {
        console.error("Error deleting message:", error);
        return response.status(500).json({
            message: "Could not delete the message"
        });
    }
});


// ==========================================================
// 2. AUTHENTICATION ROUTES
// ==========================================================

// Register a new venue and its admin account.
router.post("/api/venues/register", handleAuth.handleAuthRequest);

// Log in to an existing account.
router.post("/api/auth/login", handleAuth.handleAuthRequest);

// Request a password reset link.
router.post("/api/auth/forgot-password", handleAuth.handleAuthRequest);

// Reset the password using a token.
router.post("/api/auth/reset-password", handleAuth.handleAuthRequest);

// Log out of the current account.
router.post("/api/auth/logout", handleAuth.handleAuthRequest);

// Get information about the currently logged-in user.
router.get("/api/auth/me", handleAuth.handleAuthRequest);


// ==========================================================
// 3. VENUE ACCOUNT ROUTES
// ==========================================================

// Get the logged-in venue's information.
router.get("/api/venue", handleAuth.handleAuthRequest);

// Update the logged-in venue's information.
router.patch("/api/venue", handleAuth.handleAuthRequest);


// ==========================================================
// 4. STAFF ACCOUNT ROUTES
// ==========================================================

// Create a new staff account.
router.post("/api/staff", handleAuth.handleAuthRequest);

// Get the venue's staff accounts.
router.get("/api/staff", handleAuth.handleAuthRequest);

// Disable a staff account.
router.patch("/api/staff/:id/disable", handleAuth.handleAuthRequest);

// Delete a staff account.
router.delete("/api/staff/:id", handleAuth.handleAuthRequest);


// ==========================================================
// 5. PUBLIC VENUE LOOKUP
// ==========================================================



/*
    GET /api/venues

    Retrieves all registered venues from MongoDB.

    The customer reporting form will use this endpoint
    to display real registered venues instead of
    the three hardcoded sample venues.
*/

router.get("/api/venues", async (req, res) => {
    try {

        // Find all registered venues in MongoDB.
        // Include the address so customers can distinguish
        // between venues that have the same name.
        const venues = await Venue.find(
            {},
            { _id: 0, id: 1, name: 1, address: 1 }
        ).sort({ name: 1 });

        // Send the list of venues to the frontend.
        return res.status(200).json({
            venues: venues
        });

    } catch (error) {

        // Log the error for debugging.
        console.error("Error retrieving venues:", error);

        // Return an error if MongoDB cannot retrieve the venues.
        return res.status(500).json({
            message: "Could not retrieve venues"
        });
    }
});


/*
    GET /api/venues/:id

    Finds a registered venue using its unique ID.

    This is useful when a customer scans a venue QR code.
    The reporting form can request the venue's name
    and automatically display the correct venue.
*/

router.get("/api/venues/:id", async (req, res) => {
    try {
        // Get the venue ID from the URL.
        const venueId = req.params.id;

        // Find the venue using our application's ID.
        // This is different from MongoDB's automatic _id.
        const venue = await Venue.findOne({
            id: venueId
        });

        // If the venue does not exist, return an error.
        if (!venue) {
            return res.status(404).json({
                message: "Venue not found"
            });
        }

        // Return only the public information needed by the form.
        // We do not send account details or passwords.
        // retentionDays is used by the staff dashboard for its
        // "Need attention" card (staff can't use the admin-only /api/venue).
        return res.status(200).json({
            id: venue.id,
            name: venue.name,
            retentionDays: venue.retentionDays
        });

    } catch (error) {
        // Log the error to help with debugging.
        console.error("Error finding venue:", error);

        return res.status(500).json({
            message: "Could not retrieve venue"
        });
    }
});


// ==========================================================
// 6. VENUE QR CODE GENERATION
// ==========================================================

/*
    GET /api/venues/:id/qr

    Generates a QR code for a particular venue.

    The QR code contains a link to the customer
    reporting form with the venue's unique ID.
*/

router.get("/api/venues/:id/qr", async (req, res) => {
    try {
        // Get the venue ID from the URL.
        const venueId = req.params.id;

        // Generate the QR code.
        const qrCode = await venueQR.generateVenueQR(venueId);

        // Return the QR code and venue ID as JSON.
        return res.json({
            venueId: venueId,
            qrCode: qrCode
        });

    } catch (error) {
        console.error("Error generating QR code:", error);

        return res.status(500).json({
            error: "Could not generate QR code"
        });
    }
});


// ==========================================================
// 7. DOWNLOAD VENUE QR CODE
// ==========================================================

/*
    GET /api/venues/:id/qr/download

    Generates the venue QR code and downloads
    it as a PNG image.
*/

router.get("/api/venues/:id/qr/download", async (req, res) => {
    try {
        // Get the venue ID from the URL.
        const venueId = req.params.id;

        // Generate the QR code image.
        const qrCode = await venueQR.generateVenueQR(venueId);

        // Remove the data URL header and convert
        // the Base64 image into a PNG buffer.
        const image = Buffer.from(
            qrCode.split(",")[1],
            "base64"
        );

        // Tell the browser that the file is a PNG image.
        res.setHeader("Content-Type", "image/png");

        // Tell the browser to download the image.
        res.setHeader(
            "Content-Disposition",
            "attachment; filename=venue-qr.png"
        );

        // Send the PNG image to the browser.
        return res.send(image);

    } catch (error) {
        console.error("Error downloading QR code:", error);

        return res.status(500).json({
            error: "Could not download QR code"
        });
    }
});


// ==========================================================
// 8. STAFF ITEM ROUTES
// ==========================================================

/*
    get
 */

// Get all items registered by staff (only the logged-in person's venue).
router.route("/staff/item/get/all")
    .get(requireLogin, staffFormControllers.staffGetAllItems);

// Get one found item and its possible matches.
// Only logged-in staff can access this information.
router.route("/:user_type/item/get/single/:id")
    .get(async (req, res, next) => {

        // Keep user_type because the staff controller
        // uses it to identify the type of report.
        if (req.params.user_type === "staff") {
            return requireLogin(req, res, () =>
                staffFormControllers.staffGetSingleItem(req, res)
            );
        }

        // Let other report types reach their own routes.
        next();
    });

// Add a found item and accept one photo with the report.
// Staff only: requireLogin comes first, so nobody can upload a photo without logging in.
router.route("/staff/item/post/")
    .post(requireLogin, upload.single("image"), staffFormControllers.staffPostItem);

// Update an existing item.
router.route("/staff/item/patch/:id")
    .patch(requireLogin, staffFormControllers.staffPatchItem);

// Delete an item.
router.route("/staff/item/delete/:id")
    .delete(requireLogin, staffFormControllers.staffDeleteItem);



/* Staff MATCH report. Needs json fields.
    The idea is to have a staff look at a report on the frontend, the url would have the :id field of the current report being looked at.
    This report also has an array of matching reports from the opposite collection. if Staff report -> Client report arrays, or if Client report -> Staff report arrays.
    On the frontpage there is a "match"/"reject" button on each matching report of the array being shown.
    When clicked on "match", the matching document will call staffMatchReports in staffFormControllers, and must also send a json to the backend.

    json NEEDS fields Number "client_document_id", Number "staff_document_id"

    eg. /staff/item/11/match-reports
    {
        "client_document_id": 17, // equals client object of field "_id" : 17.
        "staff_document_id": 11, // equals staff object of field "_id" : 11.
    }

    Notice how the 11 number (which is the id param of the single document being looked at).
    Unlike with reject functionality, the id url param is not needed. It exists because the current (staff/client) document is being looked at.

    matched documents use the "matching_id" field of accepted forms schema. It's a link between only 2 documents, one staff and one client.
    All matched reports are sent to the "accepted_forms" collection of the database, with a much smaller and flexible schema.
    It's in there where reports can be set to returned.
 */
router.route("/staff/item/:id/match-reports")
    .patch(requireLogin, staffFormControllers.staffMatchReports);

// Mark an approved item as returned (the owner has collected it).
// Also updates its lost report and their accepted_forms copies.
router.route("/staff/item/:id/returned")
    .patch(requireLogin, staffFormControllers.staffSetReturned);

/* Staff REJECT report. Needs json fields.
    The idea is to have a staff look at a report on the frontend, the url would have the :id field of the current report being looked at.
    This report also has an array of matching reports from the opposite collection. if Staff report -> Client report arrays, or if Client report -> Staff report arrays.
    On the frontpage there is a "match"/"reject" button on each matching report of the array being shown.
    When clicked on reject, the matching document will call staffRejectReports in staffFormControllers, and must also send a json to the backend.

    json NEEDS fields Number "client_document_id", Number "staff_document_id", String "document_type".

    eg. /staff/item/11/reject-reports // Notice how the 11 number (which is the id param of the single document being looked at). This and ":user_type" are necessary params for this functionality.
    {
        "client_document_id": 17, // equals client object of field "_id" : 17.
        "staff_document_id": 11, // equals staff object of field "_id" : 11.
        "document_type" : "staff_form", // Of the main report being looked at, not any element of the matched array. This field is part of the schema, and must be either "staff_form" or "client_form".
    }

    Rejected document use the "non_matching_document_ids" array field of each staff/client schema.
 */
router.route("/:user_type/item/:id/reject-reports")
    .patch(requireLogin, staffFormControllers.staffRejectReports);


/*
    GET /item/get

    Sends the found items from the logged-in person's venue as JSON.
    The staff dashboard (staff/dashboard.html) uses this for its table,
    and the admin dashboard uses it for the "Items logged" card.

    Shape of the reply: { data: { lost_items: [ ...items ] } }
    Newest items come first. 401 if nobody is logged in.
*/
router.get("/item/get", requireLogin, async (req, res) => {
    try {
        // staff-form-schema.js exports { StaffModel, AcceptModel }, so use StaffModel.
        // venueQuery keeps only this venue's items (see auth/require-login.js).
        const items = await StaffForm.StaffModel.find(venueQuery(req.account)).sort({ _id: -1 });

        return res.status(200).json({
            data: {
                lost_items: items
            }
        });
    } catch (error) {
        console.error("Error getting found items:", error);

        return res.status(500).json({
            message: "Could not get found items"
        });
    }
});


/*
    GET /report/get

    Sends the lost reports from the logged-in person's venue as JSON.
    Used by the Lost reports page (staff/reports.html).

    Shape of the reply: { data: { reports: [ ...reports ] } }
    Newest first. 401 if nobody is logged in.
*/
router.get("/report/get", requireLogin, async (req, res) => {
    try {
        const reports = await ClientForm.ClientModel.find(venueQuery(req.account)).sort({ _id: -1 });

        return res.status(200).json({
            data: {
                reports: reports
            }
        });
    } catch (error) {
        console.error("Error getting lost reports:", error);

        return res.status(500).json({
            message: "Could not get lost reports"
        });
    }
});


/*
    GET /staff/matches

    Every suggested match between a found item and a lost report at the
    logged-in person's venue. Used by the Matches page (staff/matches.html).

    Shape of the reply:
    {
        data: {
            matches: [
                { score: 75, matched_with: ["device_brand", ...], item: {...}, report: {...} },
                ...
            ]
        }
    }
    Best match first. Already approved or rejected pairs are left out.
    Approve and reject use the existing match-reports / reject-reports routes above.
*/
router.get("/staff/matches", requireLogin, async (req, res) => {
    try {
        const matches = await matchingControllers.getVenueMatches(venueQuery(req.account));

        return res.status(200).json({
            data: {
                matches: matches
            }
        });
    } catch (error) {
        console.error("Error getting matches:", error);

        return res.status(500).json({
            message: "Could not get matches"
        });
    }
});


// ==========================================================
// 9. CUSTOMER LOST ITEM REPORT ROUTES
// ==========================================================



// Process the customer's form answers and optional photo
// before passing the report to the customer controller.
function customerPhotoUpload(req, res, next) {

    // Reuse the existing Multer configuration so customer
    // and staff photos follow the same upload restrictions.
    upload.single("image")(req, res, function (error) {

        // Return a JSON error if Multer rejects the photo,
        // instead of sending an HTML error page.
        if (error) {

            // Give the customer a clear message if their
            // photograph exceeds the maximum allowed size.
            if (error.code === "LIMIT_FILE_SIZE") {
                return res.status(400).json({
                    message: "The photo must be 5 MB or smaller."
                });
            }

            return res.status(400).json({
                message: "Please upload one valid JPG, PNG or WebP image."
            });
        }

        // Continue to the controller once the form answers
        // and optional photograph have been processed.
        next();
    });
}

// Submit a customer lost item report with or without a photo.
router.route("/client/item/post")
    .post(customerPhotoUpload, clientFormControllers.clientPostItem);

// Support submissions directly from the report.html page.
router.route("/report.html")
    .post(customerPhotoUpload, clientFormControllers.clientPostItem);

// Edit and delete a lost report: staff only, and only their own venue's reports.
// (Customers don't have accounts, so these used to be open to anyone.)
router.route("/client/item/patch/:id")
    .patch(requireLogin, clientFormControllers.clientPatchItem);

router.route("/client/item/delete/:id")
    .delete(requireLogin, clientFormControllers.clientDeleteItem);


// ==========================================================
// 8. ACCEPTED ITEM ROUTES
// ==========================================================

// Get all documents from the collection.
router.route("/matched/get/all")
    .get(requireLogin, acceptedFormControlers.getAllAcceptedForms);

// Get matched 2 matched items. Two documents are linked by matched matching by staff.
// Staff only, and only their own venue's matches.
router.route("/matched/get/single/:id")
    .get(requireLogin, acceptedFormControlers.getCertainAcceptedForms);

/*
    SET RETURNED STATUS.
    Needs json request fields:
    {
        "matching_id": Number,
    }
    This field can be seen from the matched reports.
 */
// Staff only, and only their own venue's matches.
// (The "Mark as returned" button uses PATCH /staff/item/:id/returned instead, which also updates the item and report.)
router.route("/matched/item/:id/set-status-returned")
    .patch(requireLogin, acceptedFormControlers.setReturned);

/*
    Expire documents. Much the same like any other crud.
 */
// Staff only, and only their own venue's expired items.
router.route("/expire/item/get/all")
    .get(requireLogin, expireFormControllers.getAllItems);

// Get one expired item using its report ID.
router.route("/:user_type/item/get/single/:id")
    .get(async (req, res, next) => {

        // Only expired report requests should reach this controller.
        // Keep user_type because the controller checks this parameter.
        if (req.params.user_type === "expire") {

            // Check that the user is logged in before retrieving
            // the expired report from their venue.
            return requireLogin(req, res, () =>
                expireFormControllers.getSingleItem(req, res)
            );
        }

        // Unsupported report types should not return any report data.
        next();
    });

// DELETE (not GET), so just opening a link in the browser can't delete anything.
router.route("/expire/item/delete/single/:id")
    .delete(requireLogin, expireFormControllers.deleteItem);




// ==========================================================
// PROTECTED PHOTO ACCESS
// ==========================================================

// Only logged-in venue accounts can access uploaded photographs.
router.get("/uploads/:filename", requireLogin, async (req, res) => {
    try {
        const filename = req.params.filename;

        // Only allow UUID filenames with supported image extensions.
        // This prevents people from requesting JavaScript files
        // or accessing files outside the uploads directory.
        const validFilename = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}\.(jpg|jpeg|png|webp)$/i;

        if (!validFilename.test(filename)) {
            return res.status(404).json({
                message: "Photo not found."
            });
        }

        // Build the same image path that is saved in the reports.
        const imagePath = "/uploads/" + filename;

        // Only search reports belonging to the logged-in venue.
        // Knowing another photograph's filename is not enough
        // to gain access to it.
        const photoQuery = {
            ...venueQuery(req.account),
            image: imagePath
        };

        // Check the original reports as well as accepted and expired
        // reports because photographs may still be needed later.
        const reports = await Promise.all([
            StaffForm.StaffModel.exists(photoQuery),
            ClientForm.ClientModel.exists(photoQuery),
            StaffForm.AcceptModel.exists(photoQuery),
            StaffForm.ExpireModel.exists(photoQuery)
        ]);

        // If none of this venue's reports contain the photograph,
        // do not allow the account to access the file.
        if (!reports.some(report => report !== null)) {
            return res.status(404).json({
                message: "Photo not found."
            });
        }

        // Locate the photograph inside the backend uploads folder.
        const filePath = path.join(__dirname, "../uploads", filename);

        // Prevent private photographs from being publicly cached
        // or interpreted as a different type of file.
        res.setHeader("Cache-Control", "private, no-store");
        res.setHeader("X-Content-Type-Options", "nosniff");

        // Send the photograph only after checking venue ownership.
        return res.sendFile(filePath, function (error) {
            if (error && !res.headersSent) {
                return res.status(404).json({
                    message: "Photo not found."
                });
            }

            if (error) {
                res.end();
            }
        });

    } catch (error) {
        console.error("Error retrieving photograph:", error);

        return res.status(500).json({
            message: "Could not retrieve photograph."
        });
    }
});

// Export the router so server.js can use these routes.
module.exports = router;

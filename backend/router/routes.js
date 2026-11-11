
/*
    URL ROUTING

    This file handles the different URLs used by Claimed.

    Each route connects a URL to the correct controller
    or function in the backend.
*/

const express = require("express");

// Import authentication controllers and routes.
const handleAuth = require("../auth/auth-routes");

// Import the QR code generator.
const venueQR = require("../qr/venue-qr");

// Import the Venue model to find venues in MongoDB.
const Venue = require("../database/schema/venue-schema");

// Import the found items model (used by GET /item/get below).
const StaffForm = require("../database/schema/staff-form-schema");

// Import controllers for staff, customers and general pages.
const staffFormControllers = require("../controllers/staff-form-controllers");
// Handles photos uploaded with the staff found-item form.
const upload = require("../uploads/photo-upload");
const generalControllers = require("../controllers/general-controllers");
const clientFormControllers = require("../controllers/client-form-controllers");
const acceptedFormControlers = require("../controllers/accept-form-controllers");

// Create the Express router.
const router = express.Router();


// ==========================================================
// 1. GENERAL ROUTES
// ==========================================================

// Display the homepage.
router.route("/").get(generalControllers.getHome);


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
        // Only retrieve their application IDs and names.
        const venues = await Venue.find(
            {},
            { _id: 0, id: 1, name: 1 }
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

// Get all items registered by staff.
router.route("/staff/item/get/all")
    .get(staffFormControllers.staffGetAllItems);

// Get one item.
router.route("/:user_type/item/get/single/:id")
    .get(staffFormControllers.staffGetSingleItem);

// Add a found item and accept one photo with the report.
router.route("/staff/item/post/")
    .post(upload.single("image"), staffFormControllers.staffPostItem);

// Update an existing item.
router.route("/staff/item/patch/:id")
    .patch(staffFormControllers.staffPatchItem);

// Delete an item.
router.route("/staff/item/delete/:id")
    .delete(staffFormControllers.staffDeleteItem);



/* Staff VALIDATE report. Needs json fields.
    The idea is to have a staff look at a report on the frontend, the url would have the :id field of the current report being looked at.
    This report also has an array of matching reports from the opposite collection. if Staff report -> Client report arrays, or if Client report -> Staff report arrays.
    On the frontpage there is a "validate"/"reject" button on each matching report of the array being shown.
    When clicked on "validate", the matching document will call staffValidateReports in staffFormControllers, and must also send a json to the backend.

    json NEEDS fields Number "client_document_id", Number "staff_document_id"

    eg. /staff/item/11/validate-reports
    {
        "client_document_id": 17, // equals client object of field "_id" : 17.
        "staff_document_id": 11, // equals staff object of field "_id" : 11.
    }

    Notice how the 11 number (which is the id param of the single document being looked at).
    Unlike with reject functionality, the id url param is not needed. It exists because the current (staff/client) document is being looked at.

    Validated documents use the "matching_id" field of accepted forms schema. It's a link between only 2 documents, one staff and one client.
    All validated reports are sent to the "accepted_forms" collection of the database, with a much smaller and flexible schema.
    It's in there where reports can be set to returned.
 */
router.route("/staff/item/:id/validate-reports")
    .patch(staffFormControllers.staffValidateReports);

/* Staff REJECT report. Needs json fields.
    The idea is to have a staff look at a report on the frontend, the url would have the :id field of the current report being looked at.
    This report also has an array of matching reports from the opposite collection. if Staff report -> Client report arrays, or if Client report -> Staff report arrays.
    On the frontpage there is a "validate"/"reject" button on each matching report of the array being shown.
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
    .patch(staffFormControllers.staffRejectReports);


/*
    GET /item/get

    Sends every found item as JSON (not HTML like /staff/item/get).
    The staff dashboard (staff/dashboard.html) uses this for its table,
    and the admin dashboard uses it for the "Items logged" card.

    Shape of the reply: { data: { lost_items: [ ...items ] } }
    Newest items come first.
*/
router.get("/item/get", async (req, res) => {
    try {
        // staff-form-schema.js exports { StaffModel, AcceptModel }, so use StaffModel
        const items = await StaffForm.StaffModel.find().sort({ _id: -1 });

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


// ==========================================================
// 9. CUSTOMER LOST ITEM REPORT ROUTES
// ==========================================================

// Gets the customer's lost item report through the API.
router.route("/client/item/get/all")
    .get(clientFormControllers.clientGetAllItems);

// Get one item.
router.route("/:user_type/item/get/single/:id")
    .get(clientFormControllers.clientGetSingleItem);

router.route("/client/item/post")
    .post(clientFormControllers.clientPostItem);

// Submit a report from the report.html page.
router.route("/report.html")
    .post(clientFormControllers.clientPostItem);

router.route("/client/item/patch/:id")
    .patch(clientFormControllers.clientPatchItem);

router.route("/client/item/delete/:id")
    .delete(clientFormControllers.clientDeleteItem);


// ==========================================================
// 8. ACCEPTED ITEM ROUTES
// ==========================================================

// Get all documents from the collection.
router.route("/validated/get/all")
    .get(acceptedFormControlers.getAllAcceptedForms);

// Get validated 2 validated items. Two documents are linked by validated matching by staff.
router.route("/validated/get/single/:id")
    .get(acceptedFormControlers.getCertainAcceptedForms);

/*
    SET RETURNED STATUS.
    Needs json request fields:
    {
        "matching_id": Number,
    }
    This field can be seen from the validated reports.
 */
router.route("/validated/item/:id/set-status-returned")
    .patch(acceptedFormControlers.setReturned);


// Export the router so server.js can use these routes.
module.exports = router;

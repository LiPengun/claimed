
/*
    URL ROUTING

    Consider this as an index from the frontend to the backend.

    This file handles the different URLs used by Claimed.

    Each route connects a URL to the correct controller
    or function in the backend.
*/

const express = require("express"); // Import Express to create the router.
const router = express.Router();

// ==========================================================
// AUTH
// ==========================================================
const login = require("../auth/require-login"); // Login check for staff-only routes, and the "only my venue" filter.
const upload = require("../uploads/photo-upload"); // Handles photos uploaded with the staff found-item form.
const authRoutes = require("../auth/auth-routes"); // Import authentication controllers and routes.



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
// CONTROLLERS
// ==========================================================
const staffFormControllers = require("../controllers/staff-form-controllers");
const generalControllers = require("../controllers/general-controllers");
const clientFormControllers = require("../controllers/client-form-controllers");
const acceptedFormControllers = require("../controllers/accept-form-controllers");
const expireFormControllers = require("../controllers/expire-form-controllers");
const contactControllers = require("../controllers/contact-controllers");
const venueControllers = require("../controllers/venue-controllers");
const photoControllers = require("../controllers/photo-controllers");



// ==========================================================
// GENERAL ROUTES
// ==========================================================
router.get("/", generalControllers.getHome); // Display the home screen.
router.post("/api/contact", contactControllers.getContact); // Receives messages sent from the Contact Us form.

// ==========================================================
// AUTHENTICATION ROUTES
// ==========================================================
router.get("/api/auth/me", authRoutes.handleAuthRequest); // Get information about the currently logged-in user.
router.post("/api/venues/register", authRoutes.handleAuthRequest); // Register a new venue and its admin account.
router.post("/api/auth/login", authRoutes.handleAuthRequest); // Log in to an existing account.
router.post("/api/auth/forgot-password", authRoutes.handleAuthRequest); // Request a password reset link.
router.post("/api/auth/reset-password", authRoutes.handleAuthRequest); // Reset the password using a token.
router.post("/api/auth/logout", authRoutes.handleAuthRequest); // Log out of the current account.

// ==========================================================
// VENUE ACCOUNT ROUTES
// ==========================================================
router.get("/api/venue", authRoutes.handleAuthRequest); // Get the logged-in venue's information.
router.patch("/api/venue", authRoutes.handleAuthRequest); // Update the logged-in venue's information.

// ==========================================================
// STAFF ACCOUNT ROUTES
// ==========================================================
router.post("/api/staff", authRoutes.handleAuthRequest); // Create a new staff account.
router.get("/api/staff", authRoutes.handleAuthRequest); // Get the venue's staff accounts.
router.patch("/api/staff/:id/disable", authRoutes.handleAuthRequest); // Disable a staff account.
router.delete("/api/staff/:id", authRoutes.handleAuthRequest); // Delete a staff account.

// ==========================================================
// PUBLIC VENUE LOOKUP AND QR CODE
// ==========================================================
router.get("/api/venues", venueControllers.getAllVenues);
router.get("/api/venues/:id", venueControllers.getSingleVenue);
router.get("/api/venues/:id/qr", venueControllers.generateVenueQrCode);
router.get("/api/venues/:id/qr/download", venueControllers.downloadVenueQrCode);

// ==========================================================
// STAFF ITEM ROUTES
// Only logged-in staff can access this information.
// ==========================================================
router.get("/staff/item/get/all", login.requireLogin, staffFormControllers.staffGetAllItems); // Get all items registered by staff (only the logged-in person's venue).
router.get("/staff/item/get/single/:id", login.requireLogin, staffFormControllers.staffGetSingleItem);
router.post("/staff/item/post/", login.requireLogin, upload.single("image"), staffFormControllers.staffPostItem);
router.patch("/staff/item/patch/:id", login.requireLogin, staffFormControllers.staffPatchItem); // Update an existing item.
router.delete("/staff/item/delete/:id", login.requireLogin, staffFormControllers.staffDeleteItem); // Delete an item.

// Staff MATCH/REJECT/RETURNED report. Every function needs json fields, except staffGetMatchingItems.
router.patch("/staff/item/:id/match-reports", login.requireLogin, staffFormControllers.staffMatchReports)
router.patch("/:user_type/item/:id/reject-reports", login.requireLogin, staffFormControllers.staffRejectReports);
router.patch("/staff/item/:id/returned", login.requireLogin, staffFormControllers.staffSetReturned);
router.get("/staff/matches", login.requireLogin, staffFormControllers.staffGetMatchingItems);


// ==========================================================
// CUSTOMER LOST ITEM REPORT ROUTES
// ==========================================================
router.get("/client/item/get/all", login.requireLogin, clientFormControllers.clientGetAllItems);
router.post("/client/item/post", photoControllers.customerPhotoUpload, clientFormControllers.clientPostItem); // Submit a customer lost item report with or without a photo.
router.post("/report.html", photoControllers.customerPhotoUpload, clientFormControllers.clientPostItem); // Support submissions directly from the report.html page.
router.patch("/client/item/patch/:id", login.requireLogin, clientFormControllers.clientPatchItem); // Edit and delete a lost report: staff only, and only their own venue's reports.
router.delete("/client/item/delete/:id", login.requireLogin, clientFormControllers.clientDeleteItem);


// ==========================================================
// ACCEPTED ITEM ROUTES
// From the accepted form controllers using the accepted form schema.
// Contains all reports (staff and client) where status are set to "status" and "returned".
// Staff only, and only their own venue's matches.
// ==========================================================
router.get("/matched/get/all", login.requireLogin, acceptedFormControllers.getAllAcceptedForms);
router.get("/matched/get/single/:id", login.requireLogin, acceptedFormControllers.getCertainAcceptedForms); // Get matched 2 matched items. Two documents are linked by matched matching by staff.
router.patch("/matched/item/:id/set-status-returned", login.requireLogin, acceptedFormControllers.setReturned); // Needs json fields. See function setreturned.


// ==========================================================
// Expire documents. Much the same like any other crud.
// Staff only, and only their own venue's expired items.
// ==========================================================
router.get("/expire/item/get/all", login.requireLogin, expireFormControllers.getAllItems);
router.get("/expire/item/get/single/:id", login.requireLogin, expireFormControllers.getSingleItem); // Get one expired item using its report ID.
router.delete("/expire/item/delete/single/:id", login.requireLogin, expireFormControllers.deleteItem);


// ==========================================================
// PROTECTED PHOTO ACCESS
// ==========================================================
router.get("/uploads/:filename", login.requireLogin, photoControllers.viewUploadedPhoto);


// Export the router so server.js can use these routes.
module.exports = router;








/*
    old code for review and deletion.
 */

// const { requireLogin, venueQuery } = require("../auth/require-login");
// const Contact = require("../database/schema/contact-schema"); // for Contact model for the Contact Us form

/*
    turned this block to a much more simpler statement.
 */
// router.route("/:user_type/item/get/single/:id")
//     .get(async (req, res, next) => {
//
//         // Keep user_type because the staff controller
//         // uses it to identify the type of report.
//         if (req.params.user_type === "staff") {
//             return requireLogin(req, res, () =>
//                 staffFormControllers.staffGetSingleItem(req, res)
//             );
//         }
//
//         // Let other report types reach their own routes.
//         next();
//     });



/*
    These code calls are made into express routing to functions in other files.
 */
// router.post("/api/contact", async (request, response) => {
//     try {
//         // Get the details that the user entered in the form.
//         const { name, email, message } = request.body || {};
//
//         // Check that all three fields contain text.
//         if (
//             typeof name !== "string" || !name.trim() ||
//             typeof email !== "string" || !email.trim() ||
//             typeof message !== "string" || !message.trim()
//         ) {
//             return response.status(400).json({
//                 message: "Please fill in all fields."
//             });
//         }
//
//         // Check that the details are not too long.
//         if (name.length > 100 || email.length > 254 || message.length > 2000) {
//             return response.status(400).json({
//                 message: "One or more fields are too long."
//             });
//         }
//
//         // Check that the email has a basic valid format.
//         if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
//             return response.status(400).json({
//                 message: "Please enter a valid email address."
//             });
//         }
//
//         // Save the contact message in MongoDB.
//         await Contact.ContactModel.create({
//             name: name.trim(),
//             email: email.trim(),
//             message: message.trim()
//         });
//
//         // Tell the frontend that the message was saved.
//         return response.status(201).json({
//             message: "Your message has been received."
//         });
//
//     } catch (error) {
//         // If something goes wrong, show the error in the server terminal.
//         console.error("Error saving contact message:", error);
//
//         // Tell the frontend that the message could not be saved.
//         return response.status(500).json({
//             message: "Could not send your message. Please try again."
//         });
//     }
// }
// );

// router.get("/api/venues", async (req, res) => {
//     try {
//
//         // Find all registered venues in MongoDB.
//         // Include the address so customers can distinguish
//         // between venues that have the same name.
//         const venues = await Venue.find(
//             {},
//             { _id: 0, id: 1, name: 1, address: 1 }
//         ).sort({ name: 1 });
//
//         // Send the list of venues to the frontend.
//         return res.status(200).json({
//             venues: venues
//         });
//
//     } catch (error) {
//
//         // Log the error for debugging.
//         console.error("Error retrieving venues:", error);
//
//         // Return an error if MongoDB cannot retrieve the venues.
//         return res.status(500).json({
//             message: "Could not retrieve venues"
//         });
//     }
// }
// );

// router.get("/api/venues/:id", async (req, res) => {
//     try {
//         // Get the venue ID from the URL.
//         const venueId = req.params.id;
//
//         // Find the venue using our application's ID.
//         // This is different from MongoDB's automatic _id.
//         const venue = await Venue.findOne({
//             id: venueId
//         });
//
//         // If the venue does not exist, return an error.
//         if (!venue) {
//             return res.status(404).json({
//                 message: "Venue not found"
//             });
//         }
//
//         // Return only the public information needed by the form.
//         // We do not send account details or passwords.
//         // retentionDays is used by the staff dashboard for its
//         // "Need attention" card (staff can't use the admin-only /api/venue).
//         return res.status(200).json({
//             id: venue.id,
//             name: venue.name,
//             retentionDays: venue.retentionDays
//         });
//
//     } catch (error) {
//         // Log the error to help with debugging.
//         console.error("Error finding venue:", error);
//
//         return res.status(500).json({
//             message: "Could not retrieve venue"
//         });
//     }
// });

// router.get("/api/venues/:id/qr", async (req, res) => {
//     try {
//         // Get the venue ID from the URL.
//         const venueId = req.params.id;
//
//         // Generate the QR code.
//         const qrCode = await venueQR.generateVenueQR(venueId);
//
//         // Return the QR code and venue ID as JSON.
//         return res.json({
//             venueId: venueId,
//             qrCode: qrCode
//         });
//
//     } catch (error) {
//         console.error("Error generating QR code:", error);
//
//         return res.status(500).json({
//             error: "Could not generate QR code"
//         });
//     }
// }
// );

// router.get("/api/venues/:id/qr/download", async (req, res) => {
//     try {
//         // Get the venue ID from the URL.
//         const venueId = req.params.id;
//
//         // Generate the QR code image.
//         const qrCode = await venueQR.generateVenueQR(venueId);
//
//         // Remove the data URL header and convert
//         // the Base64 image into a PNG buffer.
//         const image = Buffer.from(
//             qrCode.split(",")[1],
//             "base64"
//         );
//
//         // Tell the browser that the file is a PNG image.
//         res.setHeader("Content-Type", "image/png");
//
//         // Tell the browser to download the image.
//         res.setHeader(
//             "Content-Disposition",
//             "attachment; filename=venue-qr.png"
//         );
//
//         // Send the PNG image to the browser.
//         return res.send(image);
//
//     } catch (error) {
//         console.error("Error downloading QR code:", error);
//
//         return res.status(500).json({
//             error: "Could not download QR code"
//         });
//     }
// }
// );


// router.get("/item/get", login.requireLogin, async (req, res) => {
//     try {
//         // staff-form-schema.js exports { StaffModel, AcceptModel }, so use StaffModel.
//         // venueQuery keeps only this venue's items (see auth/require-login.js).
//         const items = await StaffForm.StaffModel.find(login.venueQuery(req.account)).sort({ _id: -1 });
//
//         return res.status(200).json({
//             data: {
//                 lost_items: items
//             }
//         });
//     } catch (error) {
//         console.error("Error getting found items:", error);
//
//         return res.status(500).json({
//             message: "Could not get found items"
//         });
//     }
// });


// router.get("/report/get/item/all", login.requireLogin, async (req, res) => {
//     try {
//         const reports = await ClientForm.ClientModel.find(login.venueQuery(req.account)).sort({ _id: -1 });
//
//         return res.status(200).json({
//             data: {
//                 reports: reports
//             }
//         });
//     } catch (error) {
//         console.error("Error getting lost reports:", error);
//
//         return res.status(500).json({
//             message: "Could not get lost reports"
//         });
//     }
// });


// router.get("/:user_type/item/get/single/:id", async (req, res, next) => {
//
//         // Only expired report requests should reach this controller.
//         // Keep user_type because the controller checks this parameter.
//         if (req.params.user_type === "expire") {
//
//             // Check that the user is logged in before retrieving
//             // the expired report from their venue.
//             return login.requireLogin(req, res, () =>
//                 expireFormControllers.getSingleItem(req, res)
//             );
//         }
//
//         // Unsupported report types should not return any report data.
//         next();
//     });


// router.get("/uploads/:filename", login.requireLogin, async (req, res) => {
//     try {
//         const filename = req.params.filename;
//
//         // Only allow UUID filenames with supported image extensions.
//         // This prevents people from requesting JavaScript files
//         // or accessing files outside the uploads directory.
//         const validFilename = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}\.(jpg|jpeg|png|webp)$/i;
//
//         if (!validFilename.test(filename)) {
//             return res.status(404).json({
//                 message: "Photo not found."
//             });
//         }
//
//         // Build the same image path that is saved in the reports.
//         const imagePath = "/uploads/" + filename;
//
//         // Only search reports belonging to the logged-in venue.
//         // Knowing another photograph's filename is not enough
//         // to gain access to it.
//         const photoQuery = {
//             ...login.venueQuery(req.account),
//             image: imagePath
//         };
//
//         // Check the original reports as well as accepted and expired
//         // reports because photographs may still be needed later.
//         const reports = await Promise.all([
//             StaffForm.StaffModel.exists(photoQuery),
//             ClientForm.ClientModel.exists(photoQuery),
//             StaffForm.AcceptModel.exists(photoQuery),
//             StaffForm.ExpireModel.exists(photoQuery)
//         ]);
//
//         // If none of this venue's reports contain the photograph,
//         // do not allow the account to access the file.
//         if (!reports.some(report => report !== null)) {
//             return res.status(404).json({
//                 message: "Photo not found."
//             });
//         }
//
//         // Locate the photograph inside the backend uploads folder.
//         const filePath = path.join(__dirname, "../uploads", filename);
//
//         // Prevent private photographs from being publicly cached
//         // or interpreted as a different type of file.
//         res.setHeader("Cache-Control", "private, no-store");
//         res.setHeader("X-Content-Type-Options", "nosniff");
//
//         // Send the photograph only after checking venue ownership.
//         return res.sendFile(filePath, function (error) {
//             if (error && !res.headersSent) {
//                 return res.status(404).json({
//                     message: "Photo not found."
//                 });
//             }
//
//             if (error) {
//                 res.end();
//             }
//         });
//
//     } catch (error) {
//         console.error("Error retrieving photograph:", error);
//
//         return res.status(500).json({
//             message: "Could not retrieve photograph."
//         });
//     }
// });
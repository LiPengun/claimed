
/*
    CLIENT FORM CONTROLLERS

    Handles lost item reports submitted by customers.

    If the customer scanned a venue QR code, we check
    that the venue exists before saving the report.
*/

const ClientForm = require("../database/schema/client-form-schema");
const Venue = require("../database/schema/venue-schema");
const { isFromVenue } = require("../auth/require-login");
// Used to delete uploaded photos if a customer report
// fails validation or cannot be saved to MongoDB.
const fs = require("fs");

// Reuse the existing image validation function used by
// staff reports to check the contents of customer photos.
const { isValidImage } = require("../uploads/photo-upload");
// Sends a confirmation email containing the customer's
// submitted answers after their lost item report is saved.
// Import the emails sent when a customer submits
// a lost report or when their report expires.
const {
    sendReportConfirmationEmail,
    sendExpiryNotificationEmail
} = require("../auth/customer-email-service");
const login = require("../auth/require-login");

/*
    GET /client/get/item/all

    Sends the lost reports from the logged-in person's venue as JSON.
    Used by the Lost reports page (staff/reports.html).

    Shape of the reply: { data: { reports: [ ...reports ] } }
    Newest first. 401 if nobody is logged in.
*/
const clientGetAllItems = async (request, response) => {
    try {
        const reports = await ClientForm.ClientModel.find(login.venueQuery(request.account)).sort({ _id: -1 });

        if (!reports) {
            throw new Error ("No documents found! ");
        }
        else {
            response.status(200).json({
                data: {
                    reports: reports
                }
            });
        }
        console.log("Documents have been shown to the front page! ");
    } catch (error) {
        console.error("Error getting lost reports:", error);

        return response.status(500).json({
            message: "Could not get lost reports"
        });
    }
}

// Save a customer's lost item report to MongoDB.
const clientPostItem = async (request, response) => {

    // Track whether the report was successfully saved.
    // If submission fails, we need to remove any uploaded
    // photo that is no longer needed.
    let reportSaved = false;

    try {
        // Copy the answers submitted by the customer.
        const requestedBody = {
            ...request.body
        };

        // Customers cannot provide their own image path.
        // Only the backend should set this after validating
        // an uploaded photograph.
        delete requestedBody.image;

        // A photograph is optional, so only validate it
        // when the customer has actually uploaded one.
        if (request.file) {
            const validImage = await isValidImage(request.file.path);

            // Check the actual contents of the uploaded file,
            // rather than relying only on its name or MIME type.
                if (!validImage) {
                return response.status(400).json({
                    message: "The uploaded file is not a valid JPG, PNG or WebP image."
                });
            }

            // Save the backend-generated photo path with
            // the customer's lost item report.
            requestedBody.image = "/uploads/" + request.file.filename;
        }

        // These fields are managed by the backend, not by customers.
        // Remove them so nobody can change matching or report statuses
        // when submitting a lost item.
        delete requestedBody.status;
        delete requestedBody.matching_id;
        delete requestedBody.matched_with_document_id;
        delete requestedBody.non_matching_document_ids;
        delete requestedBody.to_be_deleted;
        delete requestedBody.document_type;
        delete requestedBody.created_on;

        // Every lost item report must belong to a registered venue.
        // The venue ID comes from a QR code or manual venue selection.
        if (typeof requestedBody.venueId !== "string" ||
            !requestedBody.venueId.trim()) {
            return response.status(400).json({
                message: "Please select a valid venue"
            });
        }

        // Find the registered venue using its unique ID.
        const venue = await Venue.findOne({
            id: requestedBody.venueId
        });

        // Reject the report if the venue does not exist.
        if (!venue) {
            return response.status(400).json({
                message: "Invalid venue ID"
            });
        }

        // Use the verified venue details from the database.
        // Do not trust the venue name submitted by the customer.
        requestedBody.venueId = venue.id;
        requestedBody.venue = venue.name;

        // Find the report with the highest numeric ID.
        const mostRecentDocument = await ClientForm.ClientModel.findOne()
            .sort({ "_id": -1 });

        // Give the new report its numeric ID.
        requestedBody._id = mostRecentDocument
            ? mostRecentDocument._id + 1
            : 0;

        // Save the completed report in MongoDB.
        const savedReport = await ClientForm.ClientModel.create(requestedBody);
        // The report now exists in MongoDB, so its uploaded
        // photograph must be kept even if sending the email fails.
        reportSaved = true;
        // Send the customer a confirmation email containing
        // the answers from their saved lost item report.
        // Only send the email after MongoDB saves the report.
        try {
            await sendReportConfirmationEmail(savedReport, venue);
        } catch (emailError) {

            // The report has already been saved successfully.
            // An email failure should not cause the customer
            // to think their report was not submitted.
            console.error(
                "Could not send confirmation email for report:",
                savedReport._id,
                emailError.message
            );
        }

        // Tell the frontend that the report was saved.
        return response.status(201).json({
            data: {
                "client_submitted_form": savedReport
            }
        });

    } catch (error) {
        // Log the error so we can investigate problems.
        console.error("Error saving client report:", error);

        // Return an error if the report could not be saved.
            return response.status(500).json({
            message: "Could not save the report"
        });

    } finally {

        // This runs whether submission succeeds or fails,
        // including when venue validation returns an error.
        if (request.file && !reportSaved) {
            try {
                await fs.promises.unlink(request.file.path);
            } catch (fileError) {

                // Log cleanup errors without changing the
                // original response sent to the customer.
                console.error(
                    "Could not delete uploaded customer photo:",
                    fileError.message
                );
            }
        }
    }
};

/*
    Edit a lost report. STAFF ONLY: the route uses requireLogin, so request.account is the
    logged-in staff member. Customers don't have accounts, so they can't edit reports.
    (This used to check the customer's email AFTER saving the change, so anyone could edit any report.)
*/
const clientPatchItem = async (request, response) => {
    try {
        // Check first, THEN change: the report must exist and be from this venue.
        const existingDocument = await ClientForm.ClientModel.findById(request.params.id);
        if (!existingDocument || !isFromVenue(existingDocument, request.account)) {
            return response.status(404).json({
                message: "Report not found. "
            });
        }

        // Copy the fields submitted by the staff member.
        const changes = { ...(request.body || {}) };

        // Do not allow MongoDB update operators or nested field paths
        // because they could bypass the protected field checks below.
        for (const field of Object.keys(changes)) {
            if (field.startsWith("$") || field.includes(".")) {
                return response.status(400).json({
                    message: "Invalid report update."
                });
            }
        }

        // Prevent edits from changing the report's identity or venue.
        delete changes._id;
        delete changes.venue;
        delete changes.venueId;

        // Only the photo upload process can assign a photograph.
        // Staff cannot manually attach another venue's image path.
        delete changes.image;

        // { new: true } sends back the report AFTER the change
        const updatedDocument = await ClientForm.ClientModel.findByIdAndUpdate(request.params.id, changes, { new: true });
        response.status(200).json({
            data: {
                lost_item: updatedDocument
            }
        });
    }
    catch (error) {
        console.log(error);
        response.status(404).json({
            message: error.message
        });
    }
}


/*
    Delete a lost report. STAFF ONLY (requireLogin), and only reports from their own venue.
*/
const clientDeleteItem = async (request, response) => {
    try {
        const document = await ClientForm.ClientModel.findById(request.params.id);
        if (!document || !isFromVenue(document, request.account)) {
            return response.status(404).json({
                message: "Report not found. "
            });
        }

        const deletedDocument = await ClientForm.ClientModel.findByIdAndDelete(request.params.id);
        console.log(deletedDocument);
        response.status(204).json({
            status: "success",
            data: {
                data: null
            }
        });
    }
    catch (error) {
        console.log(error);
        response.status(404).json({
            message: error.message
        });
    }
}

/*
    DELETE OLD LOST REPORTS (runs every night at midnight, see schedules.js)

    A lost report is deleted once it's older than its venue's retention time
    (retentionDays, set on the admin Settings page), so it doesn't disappear
    while the venue could still be holding the item.
    Matched and returned reports are kept.
*/
async function scheduledDeletion() {
    try {
        const ONE_DAY = 24 * 60 * 60 * 1000;

        // Get all venues because each venue can have
        // a different retention period for lost reports.
        const venues = await Venue.find();

        let deletedCount = 0;

        for (const venue of venues) {

            // Calculate the date before which unmatched
            // customer reports should be deleted.
            const cutOff = new Date(
                Date.now() - (venue.retentionDays || 90) * ONE_DAY
            );

            // Only select old reports belonging to this venue.
            // Matched and returned reports must be kept.
            const expiryFilter = {
                venueId: venue.id,
                created_on: { $lt: cutOff },
                status: { $nin: ["matched", "returned"] }
            };

            const venueReports = await ClientForm.ClientModel
                .find(expiryFilter).lean();

            for (const report of venueReports) {

                // Check the expiry conditions again when deleting.
                // The report may have been matched since we first
                // retrieved it from the database.
                const deletedReport = await ClientForm.ClientModel
                    .findOneAndDelete({
                        ...expiryFilter,
                        _id: report._id
                    });

                // If nothing was deleted, skip the email.
                // This also prevents repeated expiry notifications
                // if another scheduled task deleted the report first.
                if (!deletedReport) {
                    continue;
                }

                deletedCount++;

                // Notify the customer only after their report
                // has been successfully deleted.
                try {

                    if (deletedReport.email) {

                        await sendExpiryNotificationEmail(
                            deletedReport,
                            venue
                        );

                    } else {
                        console.error(
                            "Expiry email skipped for report:",
                            deletedReport._id
                        );
                    }

                } catch (emailError) {

                    // If an email fails, continue processing
                    // the remaining expired customer reports.
                    console.error(
                        "Failed to send expiry email for report:",
                        deletedReport._id,
                        emailError.message
                    );
                }
            }
        }

        // Log how many customer reports were actually deleted.
        if (deletedCount === 0) {
            console.log("No documents to expire. ");
        } else {
            console.log(
                deletedCount + " old lost report(s) deleted. "
            );
        }

    } catch (error) {
        console.log(error);
    }
}

module.exports = {
    clientGetAllItems,
    clientPostItem,
    clientPatchItem,
    clientDeleteItem,
    scheduledDeletion
};

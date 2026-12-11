/*
        STAFF FORM CONTROLLERS

        For handling staff forms with the database.
        Use the general controllers page for more general focused functionality with the frontend.

 */

// Schema
const StaffForm = require("../database/schema/staff-form-schema");
const ClientForm = require("../database/schema/client-form-schema");
const AcceptForm = require("../database/schema/accepted-forms-schema");
const ExpireForm = require("../database/schema/expire-form-schema");
const Venue = require("../database/schema/venue-schema");

// controllers
const generalControllers = require("./general-controllers");
const matchingControllers = require("./matching-controllers");

// Import the customer email function so we can notify
// the customer when staff successfully approve a match.
const {
    sendMatchConfirmationEmail,
    sendReturnedConfirmationEmail
} = require("../auth/customer-email-service");

const fs = require("fs");
const { isFromVenue, venueQuery } = require("../auth/require-login");
const { isValidImage } = require("../uploads/photo-upload");
const login = require("../auth/require-login");

// CRUD functionality.

/*
    Sends the found items from the logged-in person's venue as JSON.
    The staff dashboard (staff/dashboard.html) uses this for its table,
    and the admin dashboard uses it for the "Items logged" card.

    Shape of the reply: { itemsDocumentArray } }
    Newest items come first. 401 if nobody is logged in.
*/
const staffGetAllItems = async (request, response)=>{
    try {
        // Gets all documents from the logged-in person's venue (request.account comes from requireLogin).
        const itemsDocuments = await StaffForm.StaffModel.find(venueQuery(request.account)).sort({_id: -1}); // document in bson.
        if (!itemsDocuments) {
            throw new Error ("Could not get any found items! ");
        }
        else {
            // Sens all documents of staff submitted forms.
            response.status(200).json({
                data: {
                    itemsReports: itemsDocuments
                }
            });

            console.log("Documents have been shown to the front page! ");
        }
    }
    catch (error) {
        console.log(error);

        // Sends json error.
        response.status(500).json({
            message: error.message
        });
    }
}

/*
    parameters:
    {
        "_id" : NUMBER,
        "page_index": NUMBER, // For pagination. Default is 0.
        "page_limit": NUMBER, // For pagination. Default is 10.
    }
 */
const staffGetSingleItem = async (request, response) => {
    try {
        // Gets the item document from the server.
        const mainDocument = await StaffForm.StaffModel.findById(request.params.id);
        if (!mainDocument) {
            throw new Error ("No document found! ");
        }
        // Staff can only open items from their own venue (request.account comes from requireLogin).
        else if (request.account && !isFromVenue(mainDocument, request.account)) {
            response.status(403).json({
                message: "This item belongs to a different venue. "
            });
        }
        else {
            // Do matching. Opposite model is necessary second parameter.
            const matchingDocuments = await matchingControllers.doDocumentMatches(mainDocument, ClientForm.ClientModel);

            // Do pagination.
            // GET requests have no body, so request.body can be undefined. "|| {}" stops that crashing.
            const body = request.body || {};
            const pageLimit = body.page_limit;
            const pageIndex = body.page_index;
            const paginatedDocuments = await generalControllers.paginateDocuments(matchingDocuments, pageLimit, pageIndex);

            // Sends main document and matching documents.
            response.status(200).json({
                mainDocument,
                paginatedDocuments
            });

            console.log("Document has been shown to the front page! ");
        }
    }
    catch (error) {
        console.log(error);

        // Sends json error.
        response.status(404).json({
            message: error.message
        });
    }
}


const staffPostItem = async (request, response) => {
    try {
        // Check that the uploaded file is actually a supported image.
        if (request.file) {
            const validImage = await isValidImage(request.file.path);

            if (!validImage) {
                throw new Error("The uploaded file is not a valid JPG, PNG or WebP image.");
            }
        }

        // Get the form answers sent by the staff member.
        const requestedBody = {
            ...request.body
        };

        // Ignore manually submitted image paths.
        // Only a successfully uploaded photo can set this field.
        delete requestedBody.image;

        // Use the account already verified by requireLogin.
        const account = request.account;

        // Every found item must belong to a registered venue.
        // Make sure the logged-in account has the details needed
        // to identify the staff member and their registered venue.
        if (!account || !account.email || !account.venueId || !account.venueName) {
            throw new Error("Could not verify the staff member's account or venue.");
        }

        // Always use the logged-in account's venue details.
        // This prevents staff from submitting items for another venue.
        requestedBody.venueId = account.venueId;
        requestedBody.venue = account.venueName;
        // Use the email from the authenticated account instead of
        // trusting an email address submitted through the form.
        requestedBody.email = account.email;
        delete requestedBody.staff_email;

        // If a photo was uploaded, save its path with the item details.
        if (request.file) {
            requestedBody.image = "/uploads/" + request.file.filename;
        }

        // Find the latest item so we can give the new one an ID.
        const mostRecentDocument = await StaffForm.StaffModel.findOne()
            .sort({ "_id": -1 });

        requestedBody._id = mostRecentDocument
            ? mostRecentDocument._id + 1
            : 0;

        // Save the item details and photo path to MongoDB.
        await StaffForm.StaffModel.create(requestedBody);

        // Sends back the reference number to the frontend.
        response.status(200).json({
            ref_number: requestedBody._id
        });

    } catch (error) {
        console.log(error);

        // Delete the uploaded photo if the item could not be saved.
        if (request.file) {
            try {
                await fs.promises.unlink(request.file.path);
            } catch (fileError) {
                console.log("Could not delete uploaded photo:", fileError.message);
            }
        }

        response.status(400).json({
            message: error.message
        });
    }
}


const staffPatchItem = async (request, response) => {
    try {
        // Staff can only change items from their own venue (request.account comes from requireLogin).
        const existingDocument = await StaffForm.StaffModel.findById(request.params.id);
        if (!existingDocument || !isFromVenue(existingDocument, request.account)) {
            return response.status(404).json({
                message: "Item not found. "
            });
        }

        // Copy the fields submitted by the staff member.
        const changes = { ...(request.body || {}) };

        // Block MongoDB update operators and nested field paths
        // so staff cannot bypass the protected field checks.
        for (const field of Object.keys(changes)) {
            if (field.startsWith("$") || field.includes(".")) {
                return response.status(400).json({
                    message: "Invalid item update."
                });
            }
        }

        // Prevent edits from changing the item's identity or venue.
        delete changes._id;
        delete changes.venue;
        delete changes.venueId;

        // Photographs must be assigned through the upload process.
        // This prevents staff from attaching another venue's photo.
        delete changes.image;

        const updatedDocument = await StaffForm.StaffModel.findByIdAndUpdate(request.params.id, changes);

        response.status(200).json({
            data: {
                lost_item: updatedDocument
            }
        });
    }
    catch (error) {
        console.log(error);

        // Sends json error.
        response.status(404).json({
            message: error.message
        });
    }
}

const staffDeleteItem = async (request, response) => {
    try {
        // Staff can only delete items from their own venue (request.account comes from requireLogin).
        const existingDocument = await StaffForm.StaffModel.findById(request.params.id);
        if (!existingDocument || !isFromVenue(existingDocument, request.account)) {
            return response.status(404).json({
                message: "Item not found. "
            });
        }

        await StaffForm.StaffModel.findByIdAndDelete(request.params.id);
        console.log("Document has been deleted. ");
        response.status(204).json({
            status: "success",
            data: {
                data: null
            }
        });
    }
    catch (error) {
        console.log(error);

        // Sends json error.
        response.status(404).json({
            message: error.message
        });
    }
}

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
const staffMatchReports = async (request, response) => {
    try {
        // Gets the documents from the body object.
        const body = request.body || {};
        const clientDocument = await ClientForm.ClientModel.findById(body.client_document_id);
        const staffDocument = await StaffForm.StaffModel.findById(body.staff_document_id);

        // Stop early if either one doesn't exist, or isn't from this venue.
        if (!clientDocument || !staffDocument) {
            return response.status(404).json({
                message: "Could not find the found item or the lost report. "
            });
        }
        if (!isFromVenue(clientDocument, request.account) || !isFromVenue(staffDocument, request.account)) {
            return response.status(403).json({
                message: "These items are not from your venue. "
            });
        }

        // Stop the same item or report being approved twice.
        if (clientDocument.status === "matched" || staffDocument.status === "matched") {
            return response.status(400).json({
                message: "This item or report has already been matched. "
            });
        }

        // Keep the original ids, because the lines below change _id for the accepted copies.
        const originalClientId = clientDocument._id;
        const originalStaffId = staffDocument._id;

        // Find the report with the highest numeric ID.
        const mostRecentDocument = await AcceptForm.AcceptModel.findOne().sort({ "_id": -1 });
        // Give the new report its numeric ID.
        staffDocument._id = mostRecentDocument
            ? mostRecentDocument._id + 1
            : 0;
        clientDocument._id = staffDocument._id +1;

        // Handles match process for both documents.
        const areAccepted = await matchingControllers.matchDocuments(
            clientDocument,
            staffDocument
        );

        if (!areAccepted) {
            response.status(404).json({
                message: "Items have not been accepted. "
            });
        }
        else {
            // Get the matching ID directly from the matching function.
            // This makes sure we use the reference assigned to these two reports,
            // rather than accidentally getting the reference from another match.
            // The same reference is saved on the original reports so that
            // staff can find the accepted copies when returning the item.
            const matchingId = areAccepted.matchingId;

            // Mark the original item and report as matched with each other.
            // Without this they'd keep showing up as open on the Found items,
            // Lost reports and Matches pages.
            // Update the original found item and keep the result
            // so we can check whether MongoDB found the item.
            const updatedStaffReport = await StaffForm.StaffModel.findByIdAndUpdate(originalStaffId, {
                status: "matched",
                matched_with_document_id: originalClientId,
                matching_id: matchingId
            });

            // Update the original customer report using the
            // same matching reference as the found item.
            const updatedClientReport = await ClientForm.ClientModel.findByIdAndUpdate(originalClientId, {
                status: "matched",
                matched_with_document_id: originalStaffId,
                matching_id: matchingId
            });

            // MongoDB returns null if a report could not be found.
            // Stop here if either report was missing so the customer
            // does not receive an incorrect match confirmation email.
            if (!updatedStaffReport || !updatedClientReport) {
                return response.status(500).json({
                    message: "Could not update both matched reports."
                });
            }


            // Send the confirmation email after both original reports
            // have been updated to show that they are matched.
            try {

                // Find the venue using its unique ID so we get
                // the correct venue and its contact email.
                const venue = await Venue.findOne({
                    id: clientDocument.venueId
                });

                // Only send the email if the venue exists and
                // the customer has provided an email address.
                if (venue && clientDocument.email) {

                    // Send the matching reference and collection
                    // instructions to the customer's email address.
                    await sendMatchConfirmationEmail(
                        clientDocument,
                        venue,
                        matchingId
                    );

                } else {

                    // Log that the email was skipped because
                    // the venue or customer email was missing.
                    console.error(
                        "Match confirmation email skipped for reference:",
                        matchingId
                    );
                }

            } catch (emailError) {

                // If sending the email fails, the match should
                // still remain successful in the database.
                // Log the error and continue with the response.
                console.error(
                    "Failed to send match confirmation email for reference:",
                    matchingId,
                    emailError.message
                );
            }

            response.status(200).json({
                matching_ref_number: matchingId,
                message: "Items have been successfully accepted. "
            });
        }

    }
    catch (error) {
        console.log(error);

        // Sends json error.
        response.status(404).json({
            message: error.message
        });
    }
}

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
const staffRejectReports = async (request, response) => {
    try {
        // Gets the documents from the body object.
        const body = request.body || {};

        // Check the report type before changing the database.
        if (body.document_type !== 'staff_form' && body.document_type !== 'client_form') {
            return response.status(400).json({ message: 'Invalid document type.' });
        }
        // Check that the URL refers to the report being rejected.
        const expectedId = body.document_type === "staff_form"
            ? body.staff_document_id
            : body.client_document_id;

        const expectedUserType = body.document_type === "staff_form"
            ? "staff"
            : "client";

        if (request.params.user_type !== expectedUserType ||
            String(request.params.id) !== String(expectedId)) {
            return response.status(400).json({
                message: "Report ID or type does not match the URL."
            });
        }
        const clientDocument = await ClientForm.ClientModel.findById(body.client_document_id);
        const staffDocument = await StaffForm.StaffModel.findById(body.staff_document_id);

        // Stop early if either one doesn't exist, or isn't from this venue.
        if (!clientDocument || !staffDocument) {
            return response.status(404).json({
                message: "Could not find the found item or the lost report. "
            });
        }
        if (!isFromVenue(clientDocument, request.account) || !isFromVenue(staffDocument, request.account)) {
            return response.status(403).json({
                message: "These items are not from your venue. "
            });
        }

        const hasMadeNonCompatible = await matchingControllers.makeIncompatible(clientDocument, staffDocument);

        if (!hasMadeNonCompatible) {
            return response.status(500).json({
                message: "Could not reject the match."
            });
        }

        // The frontend removes the rejected match from the page.
        response.status(200).json({
            message: "Match rejected successfully."
        });

        console.log("Items have been rejected!");
    }
    catch (error) {
        console.log(error);

        // Return a server error if the rejection fails unexpectedly.
        response.status(500).json({
            message: "Could not reject the match."
        });
    }
}

/*
    MARK AS RETURNED  (PATCH /staff/item/:id/returned)

    Mark an approved item as returned (the owner has collected it).
    Also updates its lost report and their accepted_forms copies.

    The last step: the owner has collected their item.
    Only works on an item that has already been approved as a match.
    It sets status to "returned" on:
      - the found item (so the dashboards count it as returned),
      - the lost report it was matched with (so the Lost reports page shows "Returned"),
      - their two copies in accepted_forms (found by their shared matching_id).
    It also saves the date it was returned.
*/
const staffSetReturned = async (request, response) => {
    try {
        const item = await StaffForm.StaffModel.findById(request.params.id);

        // Staff can only return items belonging to their own venue.
        if (!item || !isFromVenue(item, request.account)) {
            return response.status(404).json({
                message: "Item not found. "
            });
        }

        // Stop staff from returning the same item twice.
        if (item.status === "returned") {
            return response.status(400).json({
                message: "This item has already been returned. "
            });
        }

        // Make sure a match has been approved before returning
        // the item so we know which customer it belongs to.
        if (item.status !== "matched" ||
            item.matched_with_document_id === undefined ||
            item.matched_with_document_id === null) {
            return response.status(400).json({
                message: "Approve a match for this item first. "
            });
        }

        // Find the original customer report before changing
        // anything in the database.
        const customerReport = await ClientForm.ClientModel.findById(
            item.matched_with_document_id
        );

        // Make sure the linked customer report belongs to
        // the same venue as the staff member and found item.
        if (!customerReport ||
            !isFromVenue(customerReport, request.account)) {
            return response.status(404).json({
                message: "Matched customer report not found. "
            });
        }

        // Check that both reports are linked to each other.
        // This prevents returning an unrelated customer report.
        if (customerReport.status !== "matched" ||
            customerReport.matched_with_document_id !== item._id ||
            customerReport.matching_id !== item.matching_id) {
            return response.status(400).json({
                message: "The matched reports do not agree. "
            });
        }

        const returnedDate = new Date();

        // Only update the found item if it is still matched.
        // This helps prevent two return requests from processing
        // the same item and sending two confirmation emails.
        const updatedItem = await StaffForm.StaffModel.findOneAndUpdate(
            {
                _id: item._id,
                venueId: item.venueId,
                status: "matched"
            },
            {
                status: "returned",
                returned_date: returnedDate
            }
        );

        if (!updatedItem) {
            return response.status(400).json({
                message: "This item could not be returned. "
            });
        }

        // Update the original customer report to show that
        // the lost item has now been returned.
        const updatedCustomer = await ClientForm.ClientModel.findOneAndUpdate(
            {
                _id: customerReport._id,
                venueId: item.venueId,
                status: "matched"
            },
            {
                status: "returned"
            }
        );

        // Do not send a confirmation email if the customer's
        // report could not be updated successfully.
        if (!updatedCustomer) {
            return response.status(500).json({
                message: "Could not update the customer report. "
            });
        }

        // Update the accepted copies using both the matching
        // reference and venue ID to protect other venues' reports.
        // Older reports may not have a matching reference.
        if (item.matching_id !== undefined &&
            item.matching_id !== null) {

            const acceptedResult = await AcceptForm.AcceptModel.updateMany(
                {
                    matching_id: item.matching_id,
                    venueId: item.venueId
                },
                {
                    $set: { status: "returned" }
                }
            );

            // Each match should have two accepted reports:
            // the customer report and the staff report.
            if (acceptedResult.matchedCount !== 2) {
                return response.status(500).json({
                    message: "Could not update both accepted reports. "
                });
            }
        }

        // Send the final confirmation email only after
        // the database updates have been completed.
        try {
            const venue = await Venue.findOne({
                id: item.venueId
            });

            // We need both the venue details and the customer's
            // email address before sending the notification.
            if (venue && customerReport.email) {

                await sendReturnedConfirmationEmail(
                    customerReport,
                    venue,
                    item.matching_id
                );

            } else {
                console.error(
                    "Returned confirmation email skipped for item:",
                    item._id
                );
            }

        } catch (emailError) {

            // An email failure should not undo the return.
            // The item has already been returned successfully
            // and its status has been updated in the database.
            console.error(
                "Failed to send returned confirmation email:",
                item._id,
                emailError.message
            );
        }

        response.status(200).json({
            message: "Item has been marked as returned. "
        });

    } catch (error) {
        console.log(error);

        response.status(500).json({
            message: "Could not mark the item as returned. "
        });
    }
}

/*
    EXPIRE FOUND ITEMS (runs every night at midnight, see schedules.js)

    Each venue picks how long it keeps unclaimed items (retentionDays: 30, 60, 90 or 180,
    set on the admin Settings page). When an item goes past that, it shows on the
    "Kept too long" page so staff can hand it back or remove it.
    If nobody does anything for another GRACE_DAYS, it gets moved to the expired collection.

    Matched and returned items are never moved, because they already have an owner.
*/
const GRACE_DAYS = 7;
const ONE_DAY = 24 * 60 * 60 * 1000;   // one day in milliseconds


async function expireDocuments() {
    try {
        // Get all venues from the database.
        // Each venue may have a different number of days for keeping lost items.
        const venues = await Venue.find();

        // This array will hold all the staff reports that need to expire.
        let documents = [];

        // Check the lost items belonging to each venue.
        for (const venue of venues) {

            // Get the venue's retention period.
            // Use 90 days if the venue does not have one set.
            // Add 7 extra days as a grace period.
            const days = (venue.retentionDays || 90) + GRACE_DAYS;

            // Calculate the oldest date an item can have before it expires.
            const cutOff = new Date(Date.now() - days * ONE_DAY);

            // Find items from this venue that:
            // 1. Were found before the cut-off date.
            // 2. Have not already been matched or returned.
            // Only include reports belonging to this venue using its unique venue ID.
            const venueItems = await StaffForm.StaffModel.find({
                $and: [
                    venueQuery({
                        venueId: venue.id,
                        venueName: venue.name
                    }),
                    { "date": { $lt: cutOff } },
                    { "status": { $nin: ["matched", "returned"] } }
                ]
            }).lean();

            // Add this venue's expired items to our list.
            documents = documents.concat(venueItems);
        }

        // Stop if there are no items that need to expire.
        if (documents.length <= 0) {
            console.log("No documents to expire.");
            return;
        }

        // Find the most recent expired report.
        // We use its ID to work out the next available ID.
        const recentDocument = await ExpireForm.ExpireModel
            .findOne()
            .sort({ "_id": -1 });

        let id = recentDocument ? recentDocument._id + 1 : 0;

        // Keep the original staff report IDs in this array.
        // We will use these IDs to remove the originals after copying them.
        let ids = [];

        // Record the time when these items are being expired.
        const expiredOn = new Date();

        // Prepare each report before moving it to the expired collection.
        for (let i = 0; i < documents.length; i++) {

            // Save the original staff report ID for deletion later.
            ids[i] = documents[i]._id;

            // Keep the original reference number.
            // The expired-items page uses this to display "Ref #".
            documents[i].former_staff_form_id = documents[i]._id;

            // Save the date and time the item expired.
            // The expired-items page uses this to show the expiry date.
            documents[i].sent_on = expiredOn;

            // Give the expired copy a new ID.
            // This avoids using the original staff report ID.
            documents[i]._id = id;

            // Increase the ID for the next expired report.
            id++;
        }

        // Copy the reports into the expired collection first.
        // If copying fails, the original staff reports are not deleted.
        await StaffForm.ExpireModel.insertMany(documents);

        // Only delete the original staff reports after copying succeeds.
        await StaffForm.StaffModel.deleteMany({
            "_id": { $in: ids }
        });

        console.log(
            documents.length + " item(s) moved to the expired collection."
        );

    } catch (error) {
        // Display any errors so we can investigate what went wrong.
        console.log("Error while expiring staff reports:", error);
    }
}

/*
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
const staffGetMatchingItems = async (request, response) => {
    try {
        const matches = await matchingControllers.getVenueMatches(login.venueQuery(request.account));

        return response.status(200).json({
            data: {
                matches: matches
            }
        });
    } catch (error) {
        console.error("Error getting matches:", error);

        return response.status(500).json({
            message: "Could not get matches"
        });
    }
}


module.exports = {
    staffGetAllItems,
    staffGetSingleItem,
    staffPostItem,
    staffPatchItem,
    staffDeleteItem,
    staffMatchReports,
    staffRejectReports,
    staffSetReturned,
    expireDocuments,
    staffGetMatchingItems
}


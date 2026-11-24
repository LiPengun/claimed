
/*
    CLIENT FORM CONTROLLERS

    Handles lost item reports submitted by customers.

    If the customer scanned a venue QR code, we check
    that the venue exists before saving the report.
*/

const ClientForm = require("../database/schema/client-form-schema");
const Venue = require("../database/schema/venue-schema");
const StaffForm = require("../database/schema/staff-form-schema");
const matchingControllers = require("./matching-controllers");
const generalControllers = require("./general-controllers");
const { isFromVenue, venueQuery } = require("../auth/require-login");

const clientGetAllItems = async (request, response)=>{
    try {
        // Gets an array of documents through only an email. Clients can only see their submitted forms, not all.
        const itemsDocumentArray = await ClientForm.ClientModel.aggregate([
            {
                $match: {
                    // Necessary field.
                    "email": request.body.email
                }
            }
        ]);
        if (!itemsDocumentArray) {
            throw new Error ("No documents found! ");
        }
        else {
            // const htmlString = generalControllers.documentArrayToHtml(itemsDocumentArray);
            // // Sends the html.
            // response.status(200);
            // response.setHeader("Content-Type", "text/html; charset=utf-8");
            // response.send(htmlString);

            // Sends main document and matching documents.
            response.status(200).json({
                itemsDocumentArray,
            });

            console.log("Documents have been shown to the front page! ");
        }
    }
    catch (error) {
        // response.status(404);
        // response.setHeader("Content-Type", "text/html; charset=utf-8");
        // response.end(error.message);
        // console.log(error);

        response.status(404).json({
            message: error.message
        });
    }
}

/*
    parameters:
    {
        "_id" : NUMBER,
        "page_index": NUMBER, // For pagination.
        "page_limit": NUMBER, // For pagination.
    }
 */
const clientGetSingleItem = async (request, response) => {
    try {
        // Gets the item document from the server.
        const mainDocument = request.params.user_type === "client" ? await ClientForm.ClientModel.findById(request.params.id) : null;
        if (!mainDocument) {
            throw new Error ("No document found! ");
        }
        // GET requests have no body, so request.body can be undefined. "|| {}" stops that crashing.
        else  if (!((request.body || {}).email === mainDocument.email)) {
            throw new Error("Item is not from your account! ");
        }
        else {
            // Should clients see matching? Staff would preferably be seeing the matching documents.
            // Do matching. Opposite model is necessary second parameter.
            const matchingDocuments = await matchingControllers.doDocumentMatches(mainDocument, StaffForm.StaffModel);

            // Do pagination.
            const pageLimit = request.body.page_limit;   // request.body is always set here (checked above)
            const pageIndex = request.body.page_index;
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
        // console.log(error);
        // response.status(404);
        // response.setHeader("Content-Type", "text/html; charset=utf-8");
        // response.end(error.message);
        response.status(404).json({
            message: error.message
        });
    }
}

// Save a customer's lost item report to MongoDB.
const clientPostItem = async (request, response) => {
    try {
        // Copy the answers submitted by the customer.
        const requestedBody = {
            ...request.body
        };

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

        // Don't let an edit move the report to another venue or change its id.
        const changes = { ...(request.body || {}) };
        delete changes._id;
        delete changes.venue;
        delete changes.venueId;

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
        const ONE_DAY = 24 * 60 * 60 * 1000;   // one day in milliseconds

        // Go through every venue, because each one can have its own retention time.
        const venues = await Venue.find();
        let documents = [];

        for (const venue of venues) {
            const cutOff = new Date(Date.now() - (venue.retentionDays || 90) * ONE_DAY);

            const venueReports = await ClientForm.ClientModel.find({
                $and: [
                    venueQuery({ venueId: venue.id, venueName: venue.name }),
                    { "created_on": { $lt: cutOff } },
                    { "status": { $nin: ["matched", "returned"] } }
                ]
            }).lean();

            documents = documents.concat(venueReports);
        }

        // If no documents, return.
        if (documents.length<=0) {
            console.log("No documents to expire. ");
            return;
        }

        // For the deletion of staff documents in staff schema.
        let ids = [];
        for (let i = 0; i<documents.length; i++) { ids[i] = documents[i]._id; }
        console.log(documents.length + " old lost report(s) deleted. ");

        await ClientForm.ClientModel.deleteMany({
            "_id" : ids
        });
    }
    catch (error) {
        console.log(error);
    }
}

module.exports = {
    clientGetAllItems,
    clientGetSingleItem,
    clientPostItem,
    clientPatchItem,
    clientDeleteItem,
    scheduledDeletion
};

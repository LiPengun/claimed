/*
        STAFF FORM CONTROLLERS

        For handling staff forms with the database.
        Use the general controllers page for more general focused functionality with the frontend.

 */

const StaffForm = require("../database/schema/staff-form-schema");
const generalControllers = require("./general-controllers");
const matchingControllers = require("./matching-controllers");
const ClientForm = require("../database/schema/client-form-schema");
const AcceptForm = require("../database/schema/accepted-forms-schema");
const clientFormControllers = require("./client-form-controllers");



const fs = require("fs");
const { getAccount, isFromVenue, venueQuery } = require("../auth/require-login");
const { isValidImage } = require("../uploads/photo-upload");

// CRUD functionality.
const staffGetAllItems = async (request, response)=>{
    try {
        // Gets all documents from the logged-in person's venue (request.account comes from requireLogin).
        const itemsDocumentArray = await StaffForm.StaffModel.find(venueQuery(request.account)).sort({_id: -1}); // document in bson.
        if (!itemsDocumentArray) {
            throw new Error ("No documents found! ");
        }
        else {
            // Sens all documents of staff submitted forms.
            response.status(200).json({
                itemsDocumentArray
            });

            console.log("Documents have been shown to the front page! ");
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
        const mainDocument = request.params.user_type === "staff" ? await StaffForm.StaffModel.findById(request.params.id) : null;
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

        // If staff are logged in, save THEIR venue, not whatever the form's venue dropdown said.
        // This makes sure found items and lost reports from the same venue can be matched.
        const account = await getAccount(request);
        if (account) {
            requestedBody.venueId = account.venueId;
            if (account.venueName) {
                requestedBody.venue = account.venueName;
            }
        }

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
        const savedReport = await StaffForm.StaffModel.create(requestedBody);

        response.status(201).json({
            data: {
                staff_submitted_form: savedReport
            }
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

        // Don't let an edit move the item to another venue or change its id.
        const changes = { ...(request.body || {}) };
        delete changes._id;
        delete changes.venue;
        delete changes.venueId;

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

        const deletedDocument = await StaffForm.StaffModel.findByIdAndDelete(request.params.id);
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

        // Sends json error.
        response.status(404).json({
            message: error.message
        });
    }
}

/*
    REPORT/ITEM VALIDATION.
    This is for when lost items have been physically returned to the customer.
    The idea is to have items be given an object of 2 id fields,
    function gets both documents from their respective collections using those fields.
    Then validates those documents using the dedicated function for that.
    This function is a data sender to the frontend.

    Required body type: JSON array of 2 id fields.
    eg.
    {
        "client_document_id", // For getting a document using the document field id.
        "staff_document_id
    }
 */
const staffValidateReports = async (request, response) => {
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
        if (clientDocument.status === "validated" || staffDocument.status === "validated") {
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

        // Handles validate process for both documents.
        const areAccepted = await matchingControllers.validateDocuments(
            clientDocument,
            staffDocument
        );

        if (!areAccepted) {
            response.status(404).json({
                message: "Items have not been accepted. "
            });
        }
        else {
            // Mark the original item and report as matched with each other.
            // Without this they'd keep showing up as open on the Found items,
            // Lost reports and Matches pages.
            await StaffForm.StaffModel.findByIdAndUpdate(originalStaffId, {
                status: "validated",
                matched_with_document_id: originalClientId
            });
            await ClientForm.ClientModel.findByIdAndUpdate(originalClientId, {
                status: "validated",
                matched_with_document_id: originalStaffId
            });

            response.status(200).json({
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

const staffRejectReports = async (request, response) => {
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

        const hasMadeNonCompatible = await matchingControllers.makeIncompatible(clientDocument, staffDocument);

        if (!hasMadeNonCompatible || !request.body.document_type) {
            response.status(404).json({
                message: "Items have not been made incompatible or document type not specified. "
            });
        }
        else {
            // Does the get request again, but with rejected id array should make opposite documents with the array incompatible.
            if (request.body.document_type === "staff_form") {
                await staffGetSingleItem(request, response);
            }
            else if (request.body.document_type === "client_form") {
                await clientFormControllers.clientGetSingleItem(request, response);
            }
            console.log("Items have been rejected! ");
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

module.exports = {
    staffGetAllItems,
    staffGetSingleItem,
    staffPostItem,
    staffPatchItem,
    staffDeleteItem,
    staffValidateReports,
    staffRejectReports
}


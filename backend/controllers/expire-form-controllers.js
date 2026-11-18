/*
    EXPIRE FORM CONTROLLERS

    For handling of the "expired_form" schema/collection.
 */
// Schema
const ExpireForm = require("../database/schema/expire-form-schema");
const ClientForm = require("../database/schema/client-form-schema");
const StaffForm = require("../database/schema/staff-form-schema");

// Controllers
const matchingControllers = require("./matching-controllers");
const generalControllers = require("./general-controllers");
const { getAccount, isFromVenue, venueQuery } = require("../auth/require-login");

const getAllItems = async (request, response) => {
    try {
        // Gets all documents from the logged-in person's venue (request.account comes from requireLogin).
        // .lean() gives plain objects with EVERY field saved (venue, item details...),
        // even though this model's schema is small and doesn't list them.
        const expiredDocumentsArray = await ExpireForm.ExpireModel.find(venueQuery(request.account)).sort({_id: -1}).lean();

        if (!expiredDocumentsArray) {
            throw new Error ("No documents found! ");
        }
        else {
            // Sens all documents of staff submitted forms.
            response.status(200).json({
                itemsDocumentArray: expiredDocumentsArray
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

const getSingleItem = async (request, response) => {
    try {
        // Gets the item document from the server.
        // .lean() so isFromVenue below can read venue and venueId (they're not in this small schema).
        const mainDocument = request.params.user_type === "expire" ? await ExpireForm.ExpireModel.findById(request.params.id).lean() : null;

        if (!mainDocument) {
            throw new Error ("No document found! ");
        }
        // Staff can only open items from their own venue (request.account comes from requireLogin).
        else if (!isFromVenue(mainDocument, request.account)) {
            response.status(403).json({
                message: "This item belongs to a different venue. "
            });
        }
        else {
            // Deprecated matching and pagination.
            // No longer need to do matching.
            // const matchingDocuments = await matchingControllers.doDocumentMatches(mainDocument, ClientForm.ClientModel);

            // Do pagination. Pagination is no longer needed.
            // GET requests have no body, so request.body can be undefined. "|| {}" stops that crashing.
            // const body = request.body || {};
            // const pageLimit = body.page_limit;
            // const pageIndex = body.page_index;
            // const paginatedDocuments = await generalControllers.paginateDocuments(matchingDocuments, pageLimit, pageIndex);

            // Sends main document and matching documents.
            response.status(200).json({
                mainDocument,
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

const deleteItem = async (request, response) => {
    try {
        // Staff can only delete items from their own venue (request.account comes from requireLogin).
        const existingDocument = await ExpireForm.ExpireModel.findById(request.params.id).lean();
        if (!existingDocument || !isFromVenue(existingDocument, request.account)) {
            return response.status(404).json({
                message: "Item not found. "
            });
        }

        const deletedDocument = await ExpireForm.ExpireModel.findByIdAndDelete(request.params.id);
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

module.exports = {
    getAllItems,
    getSingleItem,
    deleteItem
}



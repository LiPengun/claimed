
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

        // Check whether the report includes a venue ID from a QR code.
        if (requestedBody.venueId) {

            // Look for the venue using our application's unique ID.
            // We use "id", not MongoDB's "_id".
            const venue = await Venue.findOne({
                id: requestedBody.venueId
            });

            // Reject the report if the venue does not exist.
            if (!venue) {
                return response.status(400).json({
                    message: "Invalid venue ID"
                });
            }

            // Use the actual venue name stored in MongoDB.
            // This prevents a different venue name being submitted.
            requestedBody.venue = venue.name;
        }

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

const clientPatchItem = async (request, response) => {
    try {
        const updatedDocument = await ClientForm.ClientModel.findByIdAndUpdate(request.params.id, request.body);
        if (!(request.body.email === updatedDocument.email)) {
            throw new Error("Item is not from your account! ");
        }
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


const clientDeleteItem = async (request, response) => {
    try {
        const document = await ClientForm.ClientModel.findById(request.params.id);
        if (!(request.body.email === document.email)) {
            throw new Error("Item is not from your account! ");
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

module.exports = {
    clientGetAllItems,
    clientGetSingleItem,
    clientPostItem,
    clientPatchItem,
    clientDeleteItem
};

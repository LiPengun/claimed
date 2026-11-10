/*
        STAFF FORM CONTROLLERS

        For handling staff forms with the database.
        Use the general controllers page for more general focused functionality with the frontend.
 */

const StaffForm = require("../database/schema/staff-form-schema");
const generalControllers = require("./general-controllers"); // For json to html parsing functions. Useless if the frontend does the parsing instead.
const matchingControllers = require("./matching-controllers");
const ClientForm = require("../database/schema/client-form-schema");
const fs = require("fs");
const { isValidImage } = require("../uploads/photo-upload");

// CRUD functionality.
const staffGetAllItems = async (request, response)=>{
    try {
        // Gets all documents.
        const itemsDocumentArray = await StaffForm.StaffModel.find().sort({_id: -1}); // document in bson.
        if (!itemsDocumentArray) {
            throw new Error ("No documents found! ");
        }
        else {
            // Sends main document and matching documents.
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

const staffGetSingleItem = async (request, response) => {
    try {
        // Gets the item document from the server.
        const mainDocument = await StaffForm.StaffModel.findById(request.params.id);
        if (!mainDocument) {
            throw new Error ("No document found! ");
        }
        else {
            // Do matching. Opposite model is necessary second parameter.
            const matchingDocuments = await matchingControllers.doDocumentMatches(mainDocument, ClientForm.ClientModel);

            // Sends main document and matching documents.
            response.status(200).json({
                mainDocument,
                matchingDocuments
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
        const updatedDocument = await StaffForm.StaffModel.findByIdAndUpdate(request.params.id, request.body);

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
    REPORT VALIDATION.
    This is for when lost items have been physically returned to the customer.
    The idea is to have items be given an array of 2 objects, one that is the main document,
    and the other the opposite document from the matching array shown from getsingle.
    It's important to know that no matter which staff/client document is being looked at, they need to be in the correct array order.
    CLIENT document NEEDS to be on the [0] of array, and STAFF document NEEDS to be on the [1] of array.

    Required body type: JSON array of 2 objects.
    eg.
    [
        clientDocument,
        staffDocument
    ]
 */
const staffValidateReports = async (request, response) => {
    try {
        // Gets the documents from the body array.
        const clientDocument = request.body[0]; // Must be client document.
        const staffDocument = request.body[1]; // Must be staff document.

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

module.exports = {
    staffGetAllItems,
    staffGetSingleItem,
    staffPostItem,
    staffPatchItem,
    staffDeleteItem,
    staffValidateReports
}


/*
        STAFF FORM CONTROLLERS

        For handling staff forms with the database.
        Use the general controllers page for more general focused functionality with the frontend.
 */

const StaffForm = require("../database/schema/staff-form-schema");
const generalControllers = require("./general-controllers");

// CRUD functionality.
const staffGetAllItems = async (request, response)=>{
    try {
        const itemsDocumentArray = await StaffForm.find(); // document in bson.
        if (!itemsDocumentArray) {
            throw new Error ("No documents found! ");
        }
        else {
            const htmlString = generalControllers.documentArrayToHtml(itemsDocumentArray);
            // Sends the html.
            response.status(200);
            response.setHeader("Content-Type", "text/html; charset=utf-8");
            response.send(htmlString);
        }
    }
    catch (error) {
        response.status(404);
        response.setHeader("Content-Type", "text/html; charset=utf-8");
        response.end(error.message);
        console.log(error);

        // response.status(404).json({
        //     message: error.message
        // });
    }
}

const staffGetSingleItem = async (request, response) => {
    const itemDocument = await StaffForm.findById(request.params.id);
    try {
        if (!itemDocument) {
            throw new Error ("No document found! ");
        }
        else {
            console.log(itemDocument);
            console.log("Document has been shown to the front page! ");
            // for replacing a single placeholder html with object elements.
            const htmlString = generalControllers.documentToHtml(itemDocument);

            // Sends the html.
            response.status(200);
            response.setHeader("Content-Type", "text/html; charset=utf-8");
            response.end(htmlString);

            // Sends json.
            // response.status(200).json({
            //     data: {
            //         lost_item: item
            //     }
            // });
        }
    }
    catch (error) {
        response.status(404);
        response.setHeader("Content-Type", "text/html; charset=utf-8");
        response.end(error.message);
        console.log(error);

        // response.status(404).json({
        //     message: error.message
        // });
    }
}

const staffPostItem = async (request, response) => {
    try {
        // Gets the id of the first document.
        const mostRecentDocument = await StaffForm.findOne().sort({"_id": -1});
        request.body._id = 0;
        if (mostRecentDocument) { // If there's a document that exists.
            request.body._id = mostRecentDocument._id+1;
        }

        const item = await StaffForm.create(request.body);
        response.status(201).json({
            data: {
                "staff_submitted_item": item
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

const staffPatchItem = async (request, response) => {
    try {
        const updated_item = await StaffForm.findByIdAndUpdate(request.params.id, request.body);
        response.status(200).json({
            data: {
                lost_item: updated_item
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

const staffDeleteItem = async (request, response) => {
    try {
        const deleted_item = await StaffForm.findByIdAndDelete(request.params.id);
        console.log(deleted_item);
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
    staffGetAllItems,
    staffGetSingleItem,
    staffPostItem,
    staffPatchItem,
    staffDeleteItem
}


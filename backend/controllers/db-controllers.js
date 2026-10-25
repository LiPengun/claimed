/*
        DATABASE CONTROLLERS

        The main controller/operation page for how the backend interacts with the database.
        CRUD operations, and various other operations if needed.

        Ideally the interaction between backend to database and backend to the frontend should be modular/separate,
        and this is what I ideally want to do. Use the general controllers page for more general focused functionality with the frontend.

 */

const LostItems = require("../database/schema/item-schema");
const generalControllers = require("./general-controllers");

// CRUD functionality.
const getAllItems = async (request, response)=>{
    try {
        const itemsDocumentArray = await LostItems.find(); // document in bson.
        if (!itemsDocumentArray) {
            console.log("Documents are not found! ");
            response.end("No documents found!");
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
        response.status(404).json({
            message: error.message
        });
    }
}

const getSingleItem = async (request, response) => {
    const itemDocument = await LostItems.findById(request.params.id);
    try {
        if (!itemDocument) {
            console.log("Document is not found. ");
            response.end("No document found!");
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
        response.status(404).json({
            message: error.message
        });
    }
}

const postItem = async (request, response) => {
    try {
        const item = await LostItems.create(request.body);
        response.status(201).json({
            data: {
                lost_item: item
            }
        });
    }
    catch (error) {
        response.status(404).json({
            message: error.message
        });
    }
}

const patchItem = async (request, response) => {
    try {
        const updated_item = await LostItems.findByIdAndUpdate(request.params.id, request.body);
        response.status(200).json({
            data: {
                lost_item: updated_item
            }
        });
    }
    catch (error) {
        response.status(404).json({
            message: error.message
        });
    }
}

const deleteItem = async (request, response) => {
    try {
        const deleted_item = await LostItems.findByIdAndDelete(request.params.id);
        console.log(deleted_item);
        response.status(204).json({
            status: "success",
            data: {
                data: null
            }
        });
    }
    catch (error) {
        response.status(404).json({
            status: "fail",
            message: error.message
        });
    }
}



module.exports = {
    getAllItems,
    getSingleItem,
    postItem,
    patchItem,
    deleteItem
}


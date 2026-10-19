/*
        DATABASE CONTROLLERS

        The main controller/operation page for how the backend interacts with the database.
        CRUD operations, and various other operations if needed.

        Ideally the interaction between backend to database and backend to the frontend should be modular/separate,
        and this is what I ideally want to do. Use the general controllers page for more general focused functionality with the frontend.

        This page does not do any operations by itself, and should not.

        Excuse the messy code. The CRUD function works, just that they're not fully completed.

 */

const fs = require("fs");
const LostItems = require("../database/schema/item-schema");

// CRUD functionality.
const getAllItems = async (request, response)=>{

    try {
        // const itemsArray = await LostItems.find();
        const itemsJsonArray = await LostItems.find();
        response.status(200).json({
            status: "success",
            data: {
                lost_items: itemsJsonArray
            }
        });

    }
    catch (error) {
        response.status(404).json({
            message: error.message
        });
    }

}

const getSingleItem = async (request, response) => {
    const item = await LostItems.findById(request.params.id);

    try {
        response.status(200).json({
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

const postItem = async (request, response) => {
    try {
        const item = await LostItems.create(request.body);
        response.status(201).json({
            data: {
                lost_item: item
            }
        })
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


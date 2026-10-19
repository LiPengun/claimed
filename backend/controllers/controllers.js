/*
        DATABASE CONTROLLERS

        The main controller/operation page for how the backend interacts with the database.
        CRUD operations, and various other operations if needed.

        This page does not do any operations by itself, and should not.

        Excuse the messy code. The CRUD function works, just that they're not fully completed. 
 */


const fs = require("fs");
const LostItems = require("../database/schema/item-schema");

// Home page.
const homePage = fs.readFileSync("../frontend/home.html", "utf-8");

// JSON DATA.
const lostItemsArray = JSON.parse(fs.readFileSync("../backend/database/lost-items.json", "utf-8")); // Parse json to js object array. lostItemsArray is an array of multiple json data.

// THIS PAGE IS ONLY A TEMP PAGE FOR SHOWING DATA.
// I will insert moduldated code into there.
const tempPage = fs.readFileSync("../frontend/dummy-data-page.html", "utf-8");

// These pages are modulated html code for inputting into actual pages. They cannot be run on their own.
const itemsListHtml = fs.readFileSync("../frontend/items_code/items-list.html", "utf-8"); // Modulated html code. All Items Detail showcase.
const itemDetailsHtml = fs.readFileSync("../frontend/items_code/item-details.html", "utf-8"); // Modulated html code. Single Item Detail showcase.

const replacePlaceholders = require("../replace-placeholders");

const getHome = (request, response) =>{
    response.status(200);
    response.setHeader("Content-Type", "text/html");
    response.end(homePage);
}

// CRUD.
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

    // TODO: Combine json to html.
    // /*
    //     lost items array maps all (json) objects inside it, replaces the modulated code string with the json data.
    //     The variable is a string of all modulated code strings mapped together, each replaced with a json object from the jsob array.
    // */
    // const newItemsListHtml = lostItemsArray.map((jsonObject)=>{
    //     // replace modulated code string placeholder with json object, one per json array.
    //     return replacePlaceholders(itemsListHtml, jsonObject);
    // });
    // // Uses a page, and inputs the updated modulated page over the "{{%%PLACEHOLDER%%}}
    // const newDataPage = tempPage.replace("{{%%PLACEHOLDER%%}}", newItemsListHtml);
    // response.status(200).end(newDataPage);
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

    // // Params property is nothing but an objcet.
    // // All the route parameters are stored as the property of the params object, and the params object is the property of the request object.
    // const id = parseInt(request.params.id);
    // console.log(request.params);
    //
    // // Finds the object by going through them, and looks for the matching id.
    // let itemById = lostItemsArray.find((jsonObject) =>{
    //     return jsonObject._id === id;
    // });
    //
    // // If json data from the id is null.
    // if (!itemById) {
    //     response.status(404).end("Item not found! ");
    // }
    // else {
    //     // Gets one html string with the id inside the object array.
    //     const htmlStringWithId = lostItemsArray[id];
    //     // replaces the product details template with one with replaced placeholders.
    //     const newStringWithId = replacePlaceholders(itemDetailsHtml, htmlStringWithId);
    //     // Uses a page, and inputs the updated modulated page over the "{{%%PLACEHOLDER%%}}
    //     const newDataPage = tempPage.replace("{{%%PLACEHOLDER%%}}", newStringWithId);
    //     response.status(200).end(newDataPage);
    // }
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
        response.status(201).json({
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



// // Folder that holds the html pages.
// // const FRONTEND = path.join(__dirname, "../frontend");
// // TODO: Remove or edit function? Sends a static page using static htmls. Cannot send edited html files through variables.
// // Sends an html page. If the page hasn't been made yet, sends a 404 instead of crashing.
// function sendPage(response, fileName) {
//     fs.readFile(path.join(FRONTEND, fileName), "utf-8", (error, page)=>{
//         if (error) {
//             response.statusCode = 404;
//             response.end("404: Page not found! ");
//         }
//         else {
//             response.statusCode = 200;
//             response.setHeader("Content-Type", "text/html; charset=utf-8");
//             response.end(page);
//             console.log("received");
//         }
//     });
// }


module.exports = {
    getHome,
    getAllItems,
    getSingleItem,
    postItem,
    patchItem,
    deleteItem
}


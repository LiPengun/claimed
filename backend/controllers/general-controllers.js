/*
    GENERAL CONTROLLERS

    This is a bit of a general page. Until functionality (or the page) becomes more focused, we can have most of the frontend functionality here.
    Like front page controllers only, Auth/Privileges controllers, until there's a need to put them elsewhere.

    As such, this page may feel "temporary".
    Functionality here may be allocated to another controllers page if there's a need.

 */

const fs = require("fs");
const jsonControllers = require("./json-controllers");
const homePage = fs.readFileSync("../frontend/home.html", "utf-8");
const lostItemsArray = JSON.parse(fs.readFileSync("../backend/database/lost-items.json", "utf-8")); // Parse json to js object array. lostItemsArray is an array of multiple json data.
const dummyPage = fs.readFileSync("../frontend/dummy-data-page.html", "utf-8"); // THIS PAGE IS ONLY A PROTOTYPE PAGE FOR SHOWING DATA.
const prototypeItemsArrayHtml = fs.readFileSync("../frontend/items_code/items-list.html", "utf-8"); // Modulated html code. All Items Detail showcase.
const prototypeItemHtml = fs.readFileSync("../frontend/items_code/item-details.html", "utf-8"); // Modulated html code. Single Item Detail showcase.

// Sending homepage functionality.
const getHome = (request, response) =>{
    response.status(200);
    response.setHeader("Content-Type", "text/html");
    response.end(homePage);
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

/*
    lost js object array maps all (json) objects inside it, replaces the modulated code string with the json data.
    The variable is a string of all modulated code strings mapped together, each replaced with a json object from the jsob array.
*/
function documentArrayToHtml(jsObjectArray) {
    try {
        // mapping of json objects.
        const completedItemsArrayHtml = jsObjectArray.map((jsonObject) => {
            // replace modulated code string placeholder with json object, one per json array.
            return jsonControllers.replacePlaceholders(prototypeItemsArrayHtml, jsonObject);
        });
        // Uses the prototype page, and inputs the updated modulated page over the "{{%%PLACEHOLDER%%}}
        return dummyPage.replace("{{%%PLACEHOLDER%%}}", completedItemsArrayHtml);
    }
    catch (error) {
        console.log(error);
    }
}

// Replaces all the placeholders in a prototype html with object elements.
function documentToHtml (jsObject) {
    const completeItemString = jsonControllers.replacePlaceholders(prototypeItemHtml, jsObject);
    // Uses the prototype page, and inputs object elements over the "{{%%PLACEHOLDER%%}}"
    return dummyPage.replace("{{%%PLACEHOLDER%%}}", completeItemString);
}

/*  Page document array pagination. Limits how many objects are shown at a time.
    index is the parameter of the page.
    limit is the total amount of objects to be shown.
    startingIndex refers to the actual start index of an array.

    eg.
    Array size = 50.
    limit = 10.
    index = 0.
    startingIndex = index*limit; which is 0.
    if index = 1, startingIndex = 10.

    A for loop will take place getting the values within array from startingIndex to startingIndex+limit.
    All values put into a new array. This array (newDocuments) is a subset of the bigger array (allDocuments).
 */
async function paginateDocuments(allDocuments, limit = 10, index = 0) {
    try {
        // Necessary parameters.
        if (!allDocuments) {
            throw new Error ("Parameters needed!");
        }
        else {
            let newDocuments = [];
            const startingIndex = index*limit;

            // Puts all values of big array within startingIndex to startingIndex+limit, into new array.
            for (let i=0; i<limit; i++) {
                // When array limit is reached, break loop.
                if (!allDocuments[startingIndex+i]) {
                    break;
                }
                newDocuments[i] = allDocuments[startingIndex+i];
            }

            return newDocuments;
        }
    }
    catch (error) {
        console.log(error);
        return error;
    }
}

module.exports = {
    getHome,
    paginateDocuments,
    documentArrayToHtml,
    documentToHtml
}


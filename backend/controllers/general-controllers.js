/*
    GENERAL CONTROLLERS

    This is a bit of a general page. Until functionality (or the page) becomes more focused, we can have most of the frontend functionality here.
    Like front page controllers only, Auth/Privileges controllers, until there's a need to put them elsewhere.

    As such, this page may feel "temporary".
    Functionality here may be allocated to another controllers page if there's a need.

 */

const fs = require("fs");
const path = require("path");
//const homePage = fs.readFileSync("../frontend/home.html", "utf-8");

// file path looks like this lol /group19/frontend/home.html (after back pedaling /controllers and /backend into root).
const homePage = fs.readFileSync(path.join(__dirname, "../../frontend/home.html"), "utf-8");
// console.log(path.join(__dirname, "../../frontend/"));

// Sending homepage functionality.
const getHome = (request, response) =>{
    response.status(200);
    response.setHeader("Content-Type", "text/html");
    response.end(homePage);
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
}


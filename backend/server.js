
const http = require("http");
const fs = require("fs");
const url = require("url");
const path = require("path");
const replacePlaceholders = require("../backend/replace-placeholders")
const { handleAuthRequest } = require("./auth/auth-routes");

const PORT = 8000;
const IP = "127.0.0.1";

const server = http.createServer();

// Starts the server listening.
server.listen(PORT, IP, ()=>{
    console.log("Server has started. ");
});

// JSON DATA.
const lostDevicesArray = JSON.parse(fs.readFileSync("../backend/database/devices.json", "utf-8")); // Parse json to js object array. lostItemsArray is an array of multiple json data.

// THIS PAGE IS ONLY A TEMP PAGE FOR SHOWING DATA.
// I will insert moduldated code into there.
const tempPage = fs.readFileSync("../frontend/dummy-data-page.html", "utf-8");

// These pages are modulated html code for inputting into actual pages. They cannot be run on their own.
const itemsListHtml = fs.readFileSync("../frontend/items_code/items-list.html", "utf-8"); // Modulated html code. All Items Detail showcase.
const itemDetailsHtml = fs.readFileSync("../frontend/items_code/item-details.html", "utf-8"); // Modulated html code. Single Item Detail showcase.

// Folder that holds the html pages.
const FRONTEND = path.join(__dirname, "../frontend");

// TODO: Remove or edit function? Sends a static page using static htmls. Cannot send edited html files through variables.
// Sends an html page. If the page hasn't been made yet, sends a 404 instead of crashing.
function sendPage(response, fileName) {
    fs.readFile(path.join(FRONTEND, fileName), "utf-8", (error, page)=>{
        if (error) {
            response.statusCode = 404;
            response.end("404: Page not found! ");
        }
        else {
            response.statusCode = 200;
            response.setHeader("Content-Type", "text/html; charset=utf-8");
            response.end(page);
            console.log("received");
        }
    });
}

// Account system routes
server.prependListener("request", async (request, response) => {
    if (!request.url.startsWith("/api/")) {
        return;
    }

    try {
        const handled = await handleAuthRequest(request, response);

        if (!handled && !response.writableEnded) {
            response.statusCode = 404;
            response.end("404: API route not found!");
        }
    } catch (error) {
        console.error("Account system error:", error);

        if (!response.headersSent) {
            response.statusCode = 500;
            response.end("Internal server error");
        }
    }
});

// Listening to emitted events.
server.on("request", (request, response)=>{

    // Account API requests are handled above
    if (request.url.startsWith("/api/")) {
        return;
    }

    const requestedUrl = url.parse(request.url, true);
    const urlPath = requestedUrl.pathname; // Pathname are just /any/any after the ip address. "www.website.com/home" where "/home" is the path name.
    const urlQueryId = requestedUrl.query.id; // Query are the "?" operators where you can input more specific requests. Eg. ?id=1

    console.log("Got a request for " + request.url);
    // Routing URLs.
    switch (urlPath.toLowerCase()) {
        case ("/") :
        case ("/home") :
            // Sending home page.
            sendPage(response, "home.html");
            break;
        case ("/register") :
            // Sending Register venue page ("For venues" footer link).
            sendPage(response, "register.html");
            break;
        case ("/item") :
            // If query id is not found. query id is /{page}?id={id} eg. /item?id=1
            if (!urlQueryId) {
                /*
                    lost devices array maps all (json) objects inside it, replaces the modulated code string with the json data.
                    // variable is a string of all modulated code strings mapped together, each replaced with a json object from the jsob array.
                 */
                const newItemsListHtml = lostDevicesArray.map((jsonObject)=>{
                    // replace modulated code string placeholder with json object, one per json array.
                    return replacePlaceholders(itemsListHtml, jsonObject);
                });
                // Uses a page, and inputs the updated modulated page over the "{{%%PLACEHOLDER%%}}
                const newDataPage = tempPage.replace("{{%%PLACEHOLDER%%}}", newItemsListHtml);
                response.end(newDataPage);
            }
            else {
                // Gets one html string with the id inside the object array.
                const htmlStringWithId = lostDevicesArray[urlQueryId];
                // replaces the product details template with one with replaced placeholders.
                const newStringWithId = replacePlaceholders(itemDetailsHtml, htmlStringWithId);
                // Uses a page, and inputs the updated modulated page over the "{{%%PLACEHOLDER%%}}
                const newDataPage = tempPage.replace("{{%%PLACEHOLDER%%}}", newStringWithId);
                response.end(newDataPage);
            }
            break;
        default :
            // Sending error page.
            response.statusCode = 404;
            response.end("404: Page not found! ");
    }
});


/*
    Deprecated Server file.
 */


// const http = require("http");
// const fs = require("fs");
// const url = require("url");
// const path = require("path");
// const replacePlaceholders = require("../backend/replace-placeholders")
// const { handleAuthRequest } = require("./auth/auth-routes");

//
// // Account system routes
// server.prependListener("request", async (request, response) => {
//     if (!request.url.startsWith("/api/")) {
//         return;
//     }
//
//     try {
//         const handled = await handleAuthRequest(request, response);
//
//         if (!handled && !response.writableEnded) {
//             response.statusCode = 404;
//             response.end("404: API route not found!");
//         }
//     } catch (error) {
//         console.error("Account system error:", error);
//
//         if (!response.headersSent) {
//             response.statusCode = 500;
//             response.end("Internal server error");
//         }
//     }
// });
//
// // Listening to emitted events.
// server.on("request", (request, response)=>{
//
//     // Account API requests are handled above
//     if (request.url.startsWith("/api/")) {
//         return;
//     }
//
//     const requestedUrl = url.parse(request.url, true);
//     const urlPath = requestedUrl.pathname; // Pathname are just /any/any after the ip address. "www.website.com/home" where "/home" is the path name.
//     const urlQueryId = requestedUrl.query.id; // Query are the "?" operators where you can input more specific requests. Eg. ?id=1
//
//     console.log("Got a request for " + request.url);
//     // Routing URLs.
//     switch (urlPath.toLowerCase()) {
//         case ("/") :
//         case ("/home") :
//             // Sending home page.
//             sendPage(response, "home.html");
//             break;
//         case ("/register") :
//             // Sending Register venue page ("For venues" footer link).
//             sendPage(response, "register.html");
//             break;
//         case ("/item") :
//             // If query id is not found. query id is /{page}?id={id} eg. /item?id=1
//             if (!urlQueryId) {
//                 /*
//                     lost devices array maps all (json) objects inside it, replaces the modulated code string with the json data.
//                     // variable is a string of all modulated code strings mapped together, each replaced with a json object from the jsob array.
//                  */
//                 const newItemsListHtml = lostDevicesArray.map((jsonObject)=>{
//                     // replace modulated code string placeholder with json object, one per json array.
//                     return replacePlaceholders(itemsListHtml, jsonObject);
//                 });
//                 // Uses a page, and inputs the updated modulated page over the "{{%%PLACEHOLDER%%}}
//                 const newDataPage = tempPage.replace("{{%%PLACEHOLDER%%}}", newItemsListHtml);
//                 response.end(newDataPage);
//             }
//             else {
//                 // Gets one html string with the id inside the object array.
//                 const htmlStringWithId = lostDevicesArray[urlQueryId];
//                 // replaces the product details template with one with replaced placeholders.
//                 const newStringWithId = replacePlaceholders(itemDetailsHtml, htmlStringWithId);
//                 // Uses a page, and inputs the updated modulated page over the "{{%%PLACEHOLDER%%}}
//                 const newDataPage = tempPage.replace("{{%%PLACEHOLDER%%}}", newStringWithId);
//                 response.end(newDataPage);
//             }
//             break;
//         default :
//             // Sending error page.
//             response.statusCode = 404;
//             response.end("404: Page not found! ");
//     }
// });
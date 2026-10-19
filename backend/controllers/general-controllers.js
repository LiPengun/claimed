/*
    GENERAL CONTROLLERS

    This can be a placeholder until the functionality becomes more focused.
    Like front page controllers only, and Auth/Privileges controllers will be another page.
 */

const fs = require("fs");

// Home page.
const homePage = fs.readFileSync("../frontend/home.html", "utf-8");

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



module.exports = {
    getHome
}


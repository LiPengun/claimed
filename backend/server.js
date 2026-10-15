const http = require("http");
const fs = require("fs");
const url = require("url");
const path = require("path");

const PORT = 8000;
const IP = "127.0.0.1";

const server = http.createServer();

// Starts the server listening.
server.listen(PORT, IP, ()=>{
    console.log("Server has started. ");
});

// Folder that holds the html pages.
const FRONTEND = path.join(__dirname, "../frontend");

// Sends an html page. If the page hasn't been made yet, sends a 404 instead of crashing.
function sendPage(response, fileName) {
    fs.readFile(path.join(FRONTEND, fileName), "utf-8", (error, page)=>{
        if (error) {
            response.statusCode = 404;
            response.end("404: Page not found! ");
            return;
        }
        response.setHeader("Content-Type", "text/html; charset=utf-8");
        response.end(page);
    });
}

// Listening to emitted events.
server.on("request", (request, response)=>{

    let requested_url = url.parse(request.url, true);
    let url_path = requested_url.pathname;

    console.log("Got a request for " + url_path);

    // Routing URLs.
    switch (url_path.toLowerCase()) {
        case ("/") :
        case ("/home") :
            // Sending home page.
            sendPage(response, "home.html");
            break;
        case ("/register") :
            // Sending Register venue page ("For venues" footer link).
            sendPage(response, "register.html");
            break;
        default :
            // Sending error page.
            response.statusCode = 404;
            response.end("404: Page not found! ");
    }
});

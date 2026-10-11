const http = require("http");
const fs = require("fs");

const PORT = 8000;
const IP = "127.0.0.1";

const server = http.createServer();

// Current frontend paths.
const path_frontend = "../frontend";
const path_home = "/home.html";


// Starts the server listening.
server.listen(PORT, IP, ()=>{
    console.log("Server has started. ");
});

// Listening to emitted events.
server.on("request", (request, response)=>{

    // TODO: Routing urls

    // TODO: multiple front pages.

    if (request) {
        console.log("Got a request. ");

        // Sending home page.
        const page_home = fs.readFileSync(path_frontend+path_home, "utf-8");
        response.end(page_home);

    }
    else {
        // Sending error page.
        response("404: Page not found! ");
    }
});



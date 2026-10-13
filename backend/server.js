const http = require("http");
const fs = require("fs");
const url = require("url");

const PORT = 8000;
const IP = "127.0.0.1";

const server = http.createServer();

// Starts the server listening.
server.listen(PORT, IP, ()=>{
    console.log("Server has started. ");
});

// Preparing html pages.
const page_home = fs.readFileSync("../frontend/home.html", "utf-8");
const page_about = fs.readFileSync("../frontend/about.html", "utf-8");
const page_contact = fs.readFileSync("../frontend/contact_us.html", "utf-8");
const page_lost_items = fs.readFileSync("../frontend/find_lost_items.html", "utf-8");

// Listening to emitted events.
server.on("request", (request, response)=>{

    // TODO: Routing urls
    let requested_url = url.parse(request.url, true);
    let url_path = requested_url.pathname;

    switch (url_path.toLowerCase()) {
        case ("/") :
            // Sending home page.
            console.log("Got a request. ");
            response.end(page_home);
            break;
        case ("/home") :
            // Sending home page.
            console.log("Got a request. ");
            response.end(page_home);
            break;
        case ("/about") :
            // sending About page.
            console.log("Got a request. ");
            response.end(page_about);
            break;
        case ("/contact") :
            // sending About page.
            console.log("Got a request. ");
            response.end(page_contact);
            break;
        case ("/lost") :
            // sending About page.
            console.log("Got a request. ");
            response.end(page_lost_items);
            break;
        default :
            // Sending error page.
            response.end("404: Page not found! ");
    }
});



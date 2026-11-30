/*
    AUTHENTICATION CONTROLLERS

 */

const authentication = require("../auth/auth-routes");


const handleAuth = async (request, response) =>
{
    if (!request.url.startsWith("/api/")) {
        return;
    }

    try {
        const handled = await authentication.handleAuthRequest(request, response);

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
}


module.exports = {
    handleAuth
}
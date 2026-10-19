
const auth = require("./auth-service");

// Send a JSON response to the browser
function sendResponse(res, status, data, cookie) {
    const headers = {
        "Content-Type": "application/json"
    };

    if (cookie) {
        headers["Set-Cookie"] = cookie;
    }

    res.writeHead(status, headers);
    res.end(JSON.stringify(data));
}

// Read JSON data sent by the browser
function readBody(req) {
    return new Promise((resolve, reject) => {
        let body = "";

        req.on("data", chunk => {
            body += chunk;

            if (body.length > 10000) {
                req.destroy();
                reject(new Error("Request too large"));
            }
        });

        req.on("end", () => {
            try {
                resolve(JSON.parse(body));
            } catch {
                reject(new Error("Invalid JSON"));
            }
        });

        req.on("error", reject);
    });
}

// Get the session token from the browser's cookie
function getToken(req) {
    const cookies = req.headers.cookie || "";

    const sessionCookie = cookies.split(";").find(
        cookie => cookie.trim().startsWith("session=")
    );

    if (!sessionCookie) {
        return null;
    }

    return sessionCookie.trim().substring(8);
}

// Handle account-related requests
async function handleAuthRequest(req, res) {
    const url = new URL(req.url, "http://localhost");
    const path = url.pathname;
    const method = req.method;

    // Register a venue and its administrator
    if (path === "/api/venues/register" && method === "POST") {
        try {
            const data = await readBody(req);

            const venueDetails = {
                venueName: data.venueName,
                venueType: data.venueType,
                address: data.address,
                city: data.city,
                eircode: data.eircode,
                phone: data.phone
            };

            const result = auth.registerVenue(
                venueDetails,
                data.email,
                data.password
            );

            sendResponse(res, result.success ? 201 : 400, result);
        } catch {
            sendResponse(res, 400, {
                message: "Invalid request"
            });
        }

        return true;
    }

    // Log in
    if (path === "/api/auth/login" && method === "POST") {
        try {
            const data = await readBody(req);
            const result = auth.login(data.email, data.password);

            if (!result.success) {
                sendResponse(res, 401, result);
                return true;
            }

            const cookie = "session=" + result.token +
                "; HttpOnly; SameSite=Lax; Path=/; Max-Age=3600";

            sendResponse(res, 200, {
                success: true,
                message: result.message,
                account: result.account
            }, cookie);
        } catch {
            sendResponse(res, 400, {
                message: "Invalid request"
            });
        }

        return true;
    }

    // Log out
    if (path === "/api/auth/logout" && method === "POST") {
        const token = getToken(req);

        if (token) {
            auth.logout(token);
        }

        sendResponse(res, 200, {
            success: true,
            message: "Logged out"
        }, "session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0");

        return true;
    }

    // Check who is currently logged in
    if (path === "/api/auth/me" && method === "GET") {
        const user = auth.getLoggedInUser(getToken(req));

        if (!user) {
            sendResponse(res, 401, {
                message: "Not logged in"
            });
        } else {
            sendResponse(res, 200, {
                success: true,
                account: user
            });
        }

        return true;
    }


    
// View or update the logged-in administrator's venue
if (path === "/api/venue" &&
    (method === "GET" || method === "PATCH")) {

    const user = auth.getLoggedInUser(getToken(req));

    if (!user || user.role !== "admin") {
        sendResponse(res, 403, {
            message: "Administrator access required"
        });
        return true;
    }

    // View venue details
    if (method === "GET") {
        const result = auth.getVenue(user.id);

        sendResponse(res, result.success ? 200 : 404, result);
        return true;
    }

    // Update venue details
    if (method === "PATCH") {
        try {
            const details = await readBody(req);

            const result = auth.updateVenue(user.id, details);

            sendResponse(res, result.success ? 200 : 400, result);
        } catch {
            sendResponse(res, 400, {
                message: "Invalid request"
            });
        }

        return true;
    }
}


    // Staff routes require an administrator
    if (path === "/api/staff" ||
        path.startsWith("/api/staff/")) {

        const user = auth.getLoggedInUser(getToken(req));

        if (!user || user.role !== "admin") {
            sendResponse(res, 403, {
                message: "Administrator access required"
            });
            return true;
        }

        // Create staff
        if (path === "/api/staff" && method === "POST") {
            try {
                const data = await readBody(req);

                const result = auth.createStaff(
                    user.id,
                    data.email,
                    data.password
                );

                sendResponse(res, result.success ? 201 : 400, result);
            } catch {
                sendResponse(res, 400, {
                    message: "Invalid request"
                });
            }

            return true;
        }

        // View staff
        if (path === "/api/staff" && method === "GET") {
            const result = auth.getStaff(user.id);

            sendResponse(res, result.success ? 200 : 403, result);
            return true;
        }

        // Disable staff
        const match = path.match(/^\/api\/staff\/([^/]+)\/disable$/);

        if (match && method === "PATCH") {
            const staffId = match[1];

            const result = auth.disableStaff(user.id, staffId);

            sendResponse(res, result.success ? 200 : 404, result);
            return true;
        }

        sendResponse(res, 404, {
            message: "Staff route not found"
        });

        return true;
    }

    // This request does not belong to the account system
    return false;
}

module.exports = { handleAuthRequest };

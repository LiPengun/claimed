
const auth = require("./auth-service");

// Send a JSON response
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

// Get JSON data from the request
function readBody(req) {
    return Promise.resolve(req.body || {});
}

// Get the session token from the cookie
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

async function handleAuthRequest(req, res) {
    const url = new URL(req.url, "http://localhost");
    const path = url.pathname;
    const method = req.method;

    // Register a venue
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

            const result = await auth.registerVenue(
                venueDetails,
                data.email,
                data.password
            );

            sendResponse(res, result.success ? 201 : 400, result);
        } catch (error) {
            console.error(error);
            sendResponse(res, 500, {
                success: false,
                message: "Could not register venue"
            });
        }

        return true;
    }

    // Log in
    if (path === "/api/auth/login" && method === "POST") {
        try {
            const data = await readBody(req);
            const result = await auth.login(data.email, data.password);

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
        } catch (error) {
            console.error(error);
            sendResponse(res, 500, {
                success: false,
                message: "Could not log in"
            });
        }

        return true;
    }

    // Request a password reset link
    if (path === "/api/auth/forgot-password" && method === "POST") {
        try {
            // Get the email entered by the user
            const data = await readBody(req);

            // Ask the authentication service to create a reset token
            const result = await auth.requestPasswordReset(data.email);

            // Send the result back to the frontend
            sendResponse(res, result.success ? 200 : 400, result);

        } catch (error) {
            console.error("Password reset request error:", error);

            sendResponse(res, 500, {
                success: false,
                message: "Could not process password reset request"
            });
        }

        return true;
    }


    // Change the password using a reset link
    if (path === "/api/auth/reset-password" && method === "POST") {
        try {
            // Get the reset token and new password from the form
            const data = await readBody(req);

            // Check the token and save the new password
            const result = await auth.resetPassword(
                data.token,
                data.newPassword
            );

            // Tell the frontend whether the reset was successful
            sendResponse(res, result.success ? 200 : 400, result);

        } catch (error) {
            console.error("Password reset error:", error);

            sendResponse(res, 500, {
                success: false,
                message: "Could not reset password"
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

    // Get the currently logged-in user
    if (path === "/api/auth/me" && method === "GET") {
        try {
            const user = await auth.getLoggedInUser(getToken(req));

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
        } catch (error) {
            console.error(error);
            sendResponse(res, 500, {
                message: "Could not check login"
            });
        }

        return true;
    }

    // View or update venue details
    if (path === "/api/venue" &&
        (method === "GET" || method === "PATCH")) {

        try {
            const user = await auth.getLoggedInUser(getToken(req));

            if (!user || user.role !== "admin") {
                sendResponse(res, 403, {
                    message: "Administrator access required"
                });
                return true;
            }

            if (method === "GET") {
                const result = await auth.getVenue(user.id);

                sendResponse(res, result.success ? 200 : 404, result);
                return true;
            }

            if (method === "PATCH") {
                const details = await readBody(req);
                const result = await auth.updateVenue(user.id, details);

                sendResponse(res, result.success ? 200 : 400, result);
                return true;
            }
        } catch (error) {
            console.error(error);
            sendResponse(res, 500, {
                message: "Could not process venue request"
            });
        }
    }

    // Staff routes
    if (path === "/api/staff" ||
        path.startsWith("/api/staff/")) {

        try {
            const user = await auth.getLoggedInUser(getToken(req));

            if (!user || user.role !== "admin") {
                sendResponse(res, 403, {
                    message: "Administrator access required"
                });
                return true;
            }

            // Create a staff account
            if (path === "/api/staff" && method === "POST") {
                const data = await readBody(req);

                const result = await auth.createStaff(
                    user.id,
                    data.email,
                    data.password
                );

                sendResponse(res, result.success ? 201 : 400, result);
                return true;
            }

            // View staff accounts
            if (path === "/api/staff" && method === "GET") {
                const result = await auth.getStaff(user.id);

                sendResponse(res, result.success ? 200 : 403, result);
                return true;
            }

            // Disable a staff account
            const match = path.match(/^\/api\/staff\/([^/]+)\/disable$/);

            if (match && method === "PATCH") {
                const staffId = match[1];

                const result = await auth.disableStaff(user.id, staffId);

                sendResponse(res, result.success ? 200 : 404, result);
                return true;
            }

            // Delete a staff account: DELETE /api/staff/<id>
            const deleteMatch = path.match(/^\/api\/staff\/([^/]+)$/);

            if (deleteMatch && method === "DELETE") {
                const staffId = deleteMatch[1];

                const result = await auth.deleteStaff(user.id, staffId);

                sendResponse(res, result.success ? 200 : 404, result);
                return true;
            }

            sendResponse(res, 404, {
                message: "Staff route not found"
            });
        } catch (error) {
            console.error(error);
            sendResponse(res, 500, {
                message: "Could not process staff request"
            });
        }

        return true;
    }

    return false;
}

module.exports = { handleAuthRequest };

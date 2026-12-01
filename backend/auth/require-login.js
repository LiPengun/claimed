/*
    REQUIRE LOGIN

    Small helpers so a route can check who is logged in.

    How the login works: when someone logs in, the backend gives the browser a
    "session" cookie. The browser sends that cookie back with every request,
    so we can use it to find the account (and its venue).

    HOW TO USE IT
    - Put requireLogin in front of a route's controller:
          router.get("/client/item/get/all", requireLogin, myController);
      If nobody is logged in the request stops with a 401 error.
      If someone is logged in, the controller can use request.account:
          { id, venueId, email, role, venueName }

    - venueQuery(account) gives a MongoDB filter for "only this venue's documents".
*/

const auth = require("./auth-service");
const Venue = require("../database/schema/venue-schema");


// Gets the session token out of the "session" cookie (same as auth-routes.js)
function getToken(request) {
    const cookies = request.headers.cookie || "";

    const sessionCookie = cookies.split(";").find(
        cookie => cookie.trim().startsWith("session=")
    );

    if (!sessionCookie) {
        return null;
    }

    return sessionCookie.trim().substring("session=".length);
}


// Finds the logged-in account, plus its venue's name. Returns null if nobody is logged in.
async function getAccount(request) {
    const account = await auth.getLoggedInUser(getToken(request));

    if (!account) {
        return null;
    }

    // Older found items only have the venue NAME saved, so we need the name too
    const venue = await Venue.findOne({ id: account.venueId });
    account.venueName = venue ? venue.name : null;

    return account;
}


// Middleware: stops the request if nobody is logged in
async function requireLogin(request, response, next) {
    try {
        const account = await getAccount(request);

        if (!account) {
            return response.status(401).json({
                message: "Please log in first"
            });
        }

        // The controller can now use request.account
        request.account = account;
        next();

    } catch (error) {
        console.error("Login check failed:", error);

        return response.status(500).json({
            message: "Could not check who is logged in"
        });
    }
}


/*
    MongoDB filter for documents from the account's venue.
    Uses the unique venue ID instead of the venue name
    because different venues can have the same name.
*/
function venueQuery(account) {
    // Do not return any reports if the account or its venue ID is missing.
    if (!account || !account.venueId) {
        return { _id: { $exists: false } };
    }

    return {
        venueId: account.venueId
    };
}


// Checks whether a single document belongs to the account's venue.
function isFromVenue(document, account) {
    // Ownership cannot be verified if either venue ID is missing.
    if (!document || !account || !document.venueId || !account.venueId) {
        return false;
    }

    // Compare unique venue IDs instead of venue names.
    return document.venueId === account.venueId;
}


module.exports = {
    getAccount,
    requireLogin,
    venueQuery,
    isFromVenue
};

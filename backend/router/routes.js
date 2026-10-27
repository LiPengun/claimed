/*
    URL ROUTING

    This page handles all the ways that routing is done.
    Controllers and operations will be called as per the routing process.
 */

const express = require("express");
const authError = require("../controllers/auth-controllers");
const handleAuth = require("../auth/auth-routes");
const venueQR = require("../qr/venue-qr");
const staffFormControllers = require("../controllers/staff-form-controllers");
const generalControllers = require("../controllers/general-controllers");
const clientFormControllers = require("../controllers/client-form-controllers");


// Express router function makes it easy to allocating the routing urls.
const router = express.Router();

// For routing general controllers.
// We can apply chaining with get/post/patch/delete with route.get(function).post(function)...
// Will do different things depending on the request despite using the same url.
router.route("/").get(generalControllers.getHome);

// For routing authentication controllers
// TODO: Handling the auths.
router.post("/api/venues/register", handleAuth.handleAuthRequest);
router.post("/api/auth/login", handleAuth.handleAuthRequest);
router.post("/api/auth/logout", handleAuth.handleAuthRequest);
router.get("/api/auth/me", handleAuth.handleAuthRequest);

router.get("/api/venue", handleAuth.handleAuthRequest);
router.patch("/api/venue", handleAuth.handleAuthRequest);

router.post("/api/staff", handleAuth.handleAuthRequest);
router.get("/api/staff", handleAuth.handleAuthRequest);
router.patch("/api/staff/:id/disable", handleAuth.handleAuthRequest);


 // Generate QR code for a venue
router.get("/api/venues/:id/qr", async (req, res) => {
    try {
        const venueId = req.params.id;
        const qrCode = await venueQR.generateVenueQR(venueId);

        res.json({ venueId: venueId, qrCode: qrCode });
    } catch (error) {
        res.status(500).json({ error: "Could not generate QR code" });
    }
});



// Download QR code as an image
router.get("/api/venues/:id/qr/download", async (req, res) => {
    try {
        const venueId = req.params.id;
        const qrCode = await venueQR.generateVenueQR(venueId);

        // Remove the image header and convert it to a PNG
        const image = Buffer.from(qrCode.split(",")[1], "base64");

        res.setHeader("Content-Type", "image/png");
        res.setHeader("Content-Disposition", "attachment; filename=venue-qr.png");
        res.send(image);
    } catch (error) {
        res.status(500).json({ error: "Could not download QR code" });
    }
});



// For routing staff forms
router.route("/staff/item/get").get(staffFormControllers.staffGetAllItems);
router.route("/staff/item/get/:id").get(staffFormControllers.staffGetSingleItem);
router.route("/staff/item/post/").post(staffFormControllers.staffPostItem);
router.route("/staff/item/patch/:id").patch(staffFormControllers.staffPatchItem);
router.route("/staff/item/delete/:id").delete(staffFormControllers.staffDeleteItem);

// TODO: Routing Client Forms.
router.route("/client/item/post").post(clientFormControllers.clientPostItem);
router.route("/report.html").post(clientFormControllers.clientPostItem) // This is where the report.html form goes through.

module.exports = router;




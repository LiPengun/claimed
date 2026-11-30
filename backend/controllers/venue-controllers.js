/*
    VENUE CONTROLLERS
 */
const Venue = require("../database/schema/venue-schema");
const venueQR = require("../qr/venue-qr");


/*
    GET /api/venues

    Retrieves all registered venues from MongoDB.

    The customer reporting form will use this endpoint
    to display real registered venues instead of
    the three hardcoded sample venues.
*/
const getAllVenues = async (req, res) => {
    try {

        // Find all registered venues in MongoDB.
        // Include the address so customers can distinguish
        // between venues that have the same name.
        const venues = await Venue.find(
            {},
            { _id: 0, id: 1, name: 1, address: 1 }
        ).sort({ name: 1 });

        // Send the list of venues to the frontend.
        return res.status(200).json({
            venues: venues
        });

    } catch (error) {

        // Log the error for debugging.
        console.error("Error retrieving venues:", error);

        // Return an error if MongoDB cannot retrieve the venues.
        return res.status(500).json({
            message: "Could not retrieve venues"
        });
    }
}

/*
    GET /api/venues/:id

    Finds a registered venue using its unique ID.

    This is useful when a customer scans a venue QR code.
    The reporting form can request the venue's name
    and automatically display the correct venue.
*/
const getSingleVenue = async (req, res) => {
    try {
        // Get the venue ID from the URL.
        const venueId = req.params.id;

        // Find the venue using our application's ID.
        // This is different from MongoDB's automatic _id.
        const venue = await Venue.findOne({
            id: venueId
        });

        // If the venue does not exist, return an error.
        if (!venue) {
            return res.status(404).json({
                message: "Venue not found"
            });
        }

        // Return only the public information needed by the form.
        // We do not send account details or passwords.
        // retentionDays is used by the staff dashboard for its
        // "Need attention" card (staff can't use the admin-only /api/venue).
        return res.status(200).json({
            id: venue.id,
            name: venue.name,
            retentionDays: venue.retentionDays
        });

    } catch (error) {
        // Log the error to help with debugging.
        console.error("Error finding venue:", error);

        return res.status(500).json({
            message: "Could not retrieve venue"
        });
    }
}

/*
    GET /api/venues/:id/qr

    Generates a QR code for a particular venue.

    The QR code contains a link to the customer
    reporting form with the venue's unique ID.
*/
const generateVenueQrCode =  async (req, res) => {
    try {
        // Get the venue ID from the URL.
        const venueId = req.params.id;

        // Generate the QR code.
        const qrCode = await venueQR.generateVenueQR(venueId);

        // Return the QR code and venue ID as JSON.
        return res.json({
            venueId: venueId,
            qrCode: qrCode
        });

    } catch (error) {
        console.error("Error generating QR code:", error);

        return res.status(500).json({
            error: "Could not generate QR code"
        });
    }
}

/*
    GET /api/venues/:id/qr/download

    Generates the venue QR code and downloads
    it as a PNG image.
*/
const downloadVenueQrCode = async (req, res) => {
    try {
        // Get the venue ID from the URL.
        const venueId = req.params.id;

        // Generate the QR code image.
        const qrCode = await venueQR.generateVenueQR(venueId);

        // Remove the data URL header and convert
        // the Base64 image into a PNG buffer.
        const image = Buffer.from(
            qrCode.split(",")[1],
            "base64"
        );

        // Tell the browser that the file is a PNG image.
        res.setHeader("Content-Type", "image/png");

        // Tell the browser to download the image.
        res.setHeader(
            "Content-Disposition",
            "attachment; filename=venue-qr.png"
        );

        // Send the PNG image to the browser.
        return res.send(image);

    } catch (error) {
        console.error("Error downloading QR code:", error);

        return res.status(500).json({
            error: "Could not download QR code"
        });
    }
}

module.exports = {
    getAllVenues,
    getSingleVenue,
    generateVenueQrCode,
    downloadVenueQrCode
}

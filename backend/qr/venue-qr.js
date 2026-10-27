
const QRCode = require("qrcode");

// Make a QR code for a venue
async function generateVenueQR(venueId) {
    if (!venueId) {
        throw new Error("Venue ID is required");
    }

    // Link to the lost item form
    // This is a test URL for now
    const url = "https://claimed.example/report?venueId=" + encodeURIComponent(venueId);

    // Turn the link into a QR code
    const qrCode = await QRCode.toDataURL(url);

    return qrCode;
}

module.exports = { generateVenueQR };

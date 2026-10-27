const QRCode = require("qrcode");

// Make a QR code for a venue
async function generateVenueQR(venueId) {
    if (!venueId) {
        throw new Error("Venue ID is required");
    }

    // Link to the lost item form for this venue
    // Using localhost for testing
    const url = "http://localhost:8000/report.html?venueId=" + encodeURIComponent(venueId);

    // Turn the link into a QR code
    const qrCode = await QRCode.toDataURL(url);

    return qrCode;
}

module.exports = { generateVenueQR };
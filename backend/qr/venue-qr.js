const QRCode = require("qrcode");

// Make a QR code for a venue
async function generateVenueQR(venueId) {
    if (!venueId) {
        throw new Error("Venue ID is required");
    }

    // Link to the lost item form for this venue
    // Using localhost for testing
    // Use the configured website address when one is provided.
    // Otherwise, use localhost for development and testing.
    const baseUrl = process.env.PUBLIC_BASE_URL || "http://localhost:8000";

    // Build the customer reporting link for this venue.
    const url = baseUrl.replace(/\/$/, "") +
    "/report.html?venueId=" +
    encodeURIComponent(venueId);

    // Turn the link into a QR code
    const qrCode = await QRCode.toDataURL(url);

    return qrCode;
}

module.exports = { generateVenueQR };
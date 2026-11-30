const QRCode = require("qrcode");

// Generate a QR code that opens the lost item
// reporting form for a specific venue.
async function generateVenueQR(venueId) {

    // A venue ID is required so the customer report
    // can be assigned to the correct venue.
    if (!venueId) {
        throw new Error("Venue ID is required");
    }

    // Use the public website in production so customers
    // can scan QR codes using their own mobile phones.
    // During development, use the local server instead.
    const defaultUrl = process.env.NODE_ENV === "production"
        ? "https://claimed.dev"
        : "http://localhost:" + (process.env.PORT || 8000);

    // Allow the website address to be configured
    // through an environment variable if needed.
    const baseUrl = process.env.PUBLIC_BASE_URL || defaultUrl;

    // Include the unique venue ID in the reporting link
    // so the correct venue is automatically selected.
    const url = baseUrl.replace(/\/$/, "") +
        "/report.html?venueId=" +
        encodeURIComponent(venueId);

    // Convert the reporting link into a QR code image.
    const qrCode = await QRCode.toDataURL(url);

    return qrCode;
}

module.exports = { generateVenueQR };
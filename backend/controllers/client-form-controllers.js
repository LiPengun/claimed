
/*
    CLIENT FORM CONTROLLERS

    Handles lost item reports submitted by customers.

    If the customer scanned a venue QR code, we check
    that the venue exists before saving the report.
*/

const ClientForm = require("../database/schema/client-form-schema");
const Venue = require("../database/schema/venue-schema");

// Save a customer's lost item report to MongoDB.
const clientPostItem = async (request, response) => {
    try {
        // Copy the answers submitted by the customer.
        const requestedBody = {
            ...request.body
        };

        // Check whether the report includes a venue ID from a QR code.
        if (requestedBody.venueId) {

            // Look for the venue using our application's unique ID.
            // We use "id", not MongoDB's "_id".
            const venue = await Venue.findOne({
                id: requestedBody.venueId
            });

            // Reject the report if the venue does not exist.
            if (!venue) {
                return response.status(400).json({
                    message: "Invalid venue ID"
                });
            }

            // Use the actual venue name stored in MongoDB.
            // This prevents a different venue name being submitted.
            requestedBody.venue = venue.name;
        }

        // Find the report with the highest numeric ID.
        const mostRecentDocument = await ClientForm.findOne()
            .sort({ "_id": -1 });

        // Give the new report its numeric ID.
        requestedBody._id = mostRecentDocument
            ? mostRecentDocument._id + 1
            : 0;

        // Save the completed report in MongoDB.
        const item = await ClientForm.create(requestedBody);

        // Tell the frontend that the report was saved.
        return response.status(201).json({
            data: {
                client_submitted_item: item
            }
        });

    } catch (error) {
        // Log the error so we can investigate problems.
        console.error("Error saving client report:", error);

        // Return an error if the report could not be saved.
        return response.status(500).json({
            message: "Could not save the report"
        });
    }
};

module.exports = {
    clientPostItem
};

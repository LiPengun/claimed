/*
    CONTACT MESSAGES FOR THE VENUE  (used by staff/messages.html)

    GET    /api/contact            -> all messages sent to the logged-in person's venue, newest first
    POST   /api/contact/:id/reply  -> saves a reply and emails it to the person. Needs JSON: { "reply": "..." }
    DELETE /api/contact/:id        -> deletes a message (e.g. spam)

    Staff and admins can use these, but only for their own venue's messages.
    The venueId in each search makes sure of that.
 */

const Contact = require("../database/schema/contact-schema");

const getContact = async (request, response) => {
    try {
        const messages = await Contact.ContactModel
            .find({ venueId: request.account.venueId })
            .sort({ created_on: -1 }); // newest first

        return response.status(200).json({
            messages: messages
        });
    } catch (error) {
        console.error("Error getting contact messages:", error);
        return response.status(500).json({
            message: "Could not get messages"
        });
    }
}

// Receives messages sent from the Contact Us form.
const postContact = async (request, response) => {
    try {
        // Get the details that the user entered in the form.
        const { name, email, message, venueId } = request.body || {};

        // Check that all three fields contain text.
        if (
            typeof name !== "string" || !name.trim() ||
            typeof email !== "string" || !email.trim() ||
            typeof message !== "string" || !message.trim()
        ) {
            return response.status(400).json({
                message: "Please fill in all fields."
            });
        }

        // Check that the details are not too long.
        if (name.length > 100 || email.length > 254 || message.length > 2000) {
            return response.status(400).json({
                message: "One or more fields are too long."
            });
        }

        // Check that the email has a basic valid format.
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
            return response.status(400).json({
                message: "Please enter a valid email address."
            });
        }

        // Check the venue they picked really exists.
        // The message goes to that venue's staff, so it needs a real venue.
        const venue = typeof venueId === "string" ? await Venue.findOne({ id: venueId }) : null;

        if (!venue) {
            return response.status(400).json({
                message: "Please choose a venue."
            });
        }

        // Save the contact message in MongoDB.
        await Contact.ContactModel.create({
            name: name.trim(),
            email: email.trim(),
            message: message.trim(),
            venueId: venue.id,
            venue: venue.name
        });

        // Tell the frontend that the message was saved.
        return response.status(201).json({
            message: "Your message has been received."
        });

    } catch (error) {
        // If something goes wrong, show the error in the server terminal.
        console.error("Error saving contact message:", error);

        // Tell the frontend that the message could not be saved.
        return response.status(500).json({
            message: "Could not send your message. Please try again."
        });
    }
}


module.exports = {
    getContact,
    postContact
}

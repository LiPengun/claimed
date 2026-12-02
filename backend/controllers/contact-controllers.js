/*
    CONTACT MESSAGES FOR THE VENUE  (used by staff/messages.html)

    GET    /api/contact            -> all messages sent to the logged-in person's venue, newest first
    POST   /api/contact            -> Receives messages sent from the Contact Us form.
    POST   /api/contact/:id/reply  -> saves a reply and emails it to the person. Needs JSON: { "reply": "..." }
    DELETE /api/contact/:id        -> deletes a message (e.g. spam)

    Staff and admins can use these, but only for their own venue's messages.
    The venueId in each search makes sure of that.
 */


const Contact = require("../database/schema/contact-schema");
const VenueModel = require("../database/schema/venue-schema");
// Send customer replies using the shared email service.
const { sendContactReply } = require("../auth/email-service");

// Get all messages for this venue.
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
        const venue = typeof venueId === "string" ? await VenueModel.findOne({ id: venueId }) : null;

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

// Reply to one message.
const replyOneMessage = async (request, response) => {
    try {
        const reply = (request.body || {}).reply;

        // The reply needs some text, and not too much
        if (typeof reply !== "string" || !reply.trim()) {
            return response.status(400).json({
                message: "Please write a reply."
            });
        }
        if (reply.length > 2000) {
            return response.status(400).json({
                message: "Your reply is too long."
            });
        }

        // Find the message. Searching by venueId too means you can't reply to another venue's messages.
        const contact = await Contact.ContactModel.findOne({
            _id: request.params.id,
            venueId: request.account.venueId
        });

        if (!contact) {
            return response.status(404).json({
                message: "Message not found"
            });
        }

        // Send the reply when the notification email service is configured.
        // If email delivery fails, the reply is still saved in the database.
        let emailed = false;
        if (process.env.RESEND_NOTIFICATION_API_KEY && process.env.RESEND_FROM_EMAIL) {
            try {
                await sendContactReply(contact, reply.trim(), request.account.email);
                emailed = true;
            } catch (error) {
                console.error("Could not email the reply:", error.message);
            }
        }

        // Save the reply either way, so the venue can see what was said
        contact.replied = true;
        contact.reply = reply.trim();
        contact.replied_by = request.account.email;
        contact.replied_on = new Date();
        contact.reply_emailed = emailed;
        await contact.save();

        return response.status(200).json({
            message: contact,
            emailed: emailed
        });
    } catch (error) {
        // A badly formed id also ends up here.
        console.error("Error replying to message:", error);
        return response.status(500).json({
            message: "Could not save the reply"
        });
    }
}

// Delete one message.
const deleteOneReply = async (request, response) => {
    try {
        const deleted = await Contact.ContactModel.findOneAndDelete({
            _id: request.params.id,
            venueId: request.account.venueId
        });

        if (!deleted) {
            return response.status(404).json({
                message: "Message not found"
            });
        }

        return response.status(200).json({
            message: "Message deleted"
        });
    } catch (error) {
        console.error("Error deleting message:", error);
        return response.status(500).json({
            message: "Could not delete the message"
        });
    }
}

module.exports = {
    getContact,
    postContact,
    replyOneMessage,
    deleteOneReply
}

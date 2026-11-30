/*
    CONTACT CONTROLLERS.
 */

const Contact = require("../database/schema/contact-schema");

// Receives messages sent from the Contact Us form.
const getContact = async (request, response) => {
    try {
        // Get the details that the user entered in the form.
        const { name, email, message } = request.body || {};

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

        // Save the contact message in MongoDB.
        await Contact.ContactModel.create({
            name: name.trim(),
            email: email.trim(),
            message: message.trim()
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
    getContact
}

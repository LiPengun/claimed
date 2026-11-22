
/*
    CONTACT SCHEMA

    This is used to store messages sent from the Contact Us form
    on the home page.
*/

const mongoose = require("mongoose");

// This tells MongoDB what information each contact message should have.
const contactSchema = new mongoose.Schema({

    // Name of the person sending the message.
    name: {
        type: String,
        required: true, // Name cannot be empty.
        trim: true // Removes spaces before and after the name.
    },

    // Email address so we can reply to the person.
    email: {
        type: String,
        required: true, // Email cannot be empty.
        trim: true
    },

    // The message that the person writes in the form.
    message: {
        type: String,
        required: true, // Message cannot be empty.
        trim: true
    },

    // Saves the date and time when the message was submitted.
    created_on: {
        type: Date,
        default: Date.now // MongoDB uses the current date and time.
    }
});

// Creates the model that we will use to save contact messages.
// The messages will be stored in the "contact_messages" collection.
const ContactModel = mongoose.model(
    "Contact",
    contactSchema,
    "contact_messages"
);

// Makes the model available to other backend files.
module.exports = {
    ContactModel
};

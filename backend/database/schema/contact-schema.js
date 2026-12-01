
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

    // Which venue the message is for (the venue's "id", same as in venue-schema.js).
    // Only that venue's staff and admin can see the message.
    venueId: {
        type: String,
        required: true
    },

    // The venue's name, saved too so it's easy to read in MongoDB.
    venue: {
        type: String
    },

    // Saves the date and time when the message was submitted.
    created_on: {
        type: Date,
        default: Date.now // MongoDB uses the current date and time.
    },

    // ----- Filled in when someone at the venue replies (staff/messages.html) -----

    // true once the venue has replied.
    replied: {
        type: Boolean,
        default: false
    },

    // What they wrote back.
    reply: {
        type: String,
        trim: true
    },

    // The email of the staff member or admin who replied.
    replied_by: {
        type: String
    },

    // When they replied.
    replied_on: {
        type: Date
    },

    // true if the reply was emailed to the person.
    // false if it was saved but the email couldn't be sent (e.g. no email key set up).
    reply_emailed: {
        type: Boolean,
        default: false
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

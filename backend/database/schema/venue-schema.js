/*
    VENUE SCHEMA
 */
const mongoose = require("mongoose");

const venueSchema = new mongoose.Schema({
    id: {
        type: String,
        required: true,
        unique: true
    },
    name: {
        type: String,
        required: true
    },
    type: {
        type: String,
        required: true
    },
    address: {
        type: String,
        required: true
    },
    city: {
        type: String,
        required: true
    },
    eircode: {
        type: String,
        default: ""
    },
    phone: {
        type: String,
        default: ""
    },

    // Email address customers can use to contact the venue about lost items.
    // This can be a shared inbox so any member of staff can reply and
    // arrange a suitable collection time with the customer.
    // Keep it separate from the administrator's login email.
    contactEmail: {
        type: String,
        default: "",
        trim: true,
        lowercase: true
    },


    // Item retention: how many days unclaimed found items are kept
    // (30, 60, 90 or 180). Set on the admin Settings page.
    retentionDays: {
        type: Number,
        default: 90
    },
    // Places inside the venue where things get lost, e.g. "Main entrance", "Gate B".
    // Managed on the admin Locations page.
    locations: {
        type: [String],
        default: []
    }
});

module.exports = mongoose.model("Venue", venueSchema, "venues");

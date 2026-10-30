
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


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
    }
});

module.exports = mongoose.model("Venue", venueSchema, "venues");

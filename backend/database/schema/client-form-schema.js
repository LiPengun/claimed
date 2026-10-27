/*
    STAFF FORM SCHEMA

    This schema is for forms that staff would submit into the database.
 */

const mongoose = require("mongoose");

const clientFormSchema = new mongoose.Schema( {
    "_id": {
        type: Number
    },
    "category": {
        type: String,
        required: [true, "This is a required field"]
    },

    //TODO: OTHER TYPES
    // PHONE TYPE
    "phone_device_type": {
        type: String
    },

    // WALLETS TYPE
    "wallet_device_type": {
        type: String
    },
    "wallet_type_other": {
        type: String
    },
    "wallet_colour": {
        type: String
    },
    "wallet_colour_other": {
        type: String
    },

    "venue": {
        type: String,
        required: [true, "This is a required field. "]
    },
    "venue_location": {
        type: String
    },
    "venue_location_other": {
        type: String
    },
    "date": {
        type: Date,
        required: [true, "This is a required field. "]
    },
    "time": {
        type: String
    },
    "time_period": {
        type: String
    },
    "extra_details": {
        type: String
    },
    "email": {
        type: String,
        required: [true, "This is a required field. "]
    },
});

const ClientForm = mongoose.model("client_submitted_forms", clientFormSchema);

module.exports = ClientForm;



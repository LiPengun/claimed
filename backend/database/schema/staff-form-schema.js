/*
    This is only one item schema.
 */

const mongoose = require("mongoose");

// Schema for the lost items. Consider it a blueprint. 
const staffFormSchema = new mongoose.Schema( {
    "_id": {
        type: Number,
    },
    "item_type": {
        type: String,
        required: [true, "This is a required field! "], // Validator for required fields.
    },
    "description": {
        type: String,
        default: "None"
    },
    "brand": {
        type: String,
        require: [true, "This is a required field! "]
    },
    "is_damaged": {
        type: Boolean
    },
    "condition": {
        type: String
    },
    "image": {
        type: String
    }
})

// Mongo type model that allows interactions with the database. Addresses the collection of the database.
const StaffForm = mongoose.model("staff_submitted_forms", staffFormSchema);

module.exports = StaffForm;

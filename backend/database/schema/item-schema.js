const mongoose = require("mongoose");

const itemSchema = new mongoose.Schema( {
    _id: {
        type: Number,
    },
    name: {
        type: String,
        required: [true, "This is a required field! "], // Validator for required fields.
    },
    description: {
        type: String,
        default: "None"
    },
    brand: {
        type: Number,
        require: [true, "This is a required field! "]
    },
    is_damaged: {
        type: Boolean
    },
    condition: {
        type: String
    },
    image: {
        type: String
    }
})

const LostItems = mongoose.model("lost_items", itemSchema);

module.exports = LostItems;

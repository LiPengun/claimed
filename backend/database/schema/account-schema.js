/*
    ACCOUNT SCHEMA
 */
const mongoose = require("mongoose");

const accountSchema = new mongoose.Schema({
    id: {
        type: String,
        required: true,
        unique: true
    },
    venueId: {
        type: String,
        required: true
    },
    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    },
    passwordHash: {
        type: String,
        required: true
    },
    role: {
        type: String,
        required: true,
        enum: ["admin", "staff"]
    },


    
    active: {
        type: Boolean,
        default: true
    },

    // Save the hashed reset token so we can check the reset link later
    resetPasswordToken: {
        type: String,
        default: null
    },

    // Save when the reset link expires
    resetPasswordExpires: {
        type: Date,
        default: null
    }

});

module.exports = mongoose.model("Account", accountSchema, "accounts");

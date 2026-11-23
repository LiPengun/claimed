/*
    FORMS TO DELETE SCHEMA
 */

const mongoose = require("mongoose");

const expireFormSchema = new mongoose.Schema({
    "_id" : {
        type: Number
    },
    "document_type" : {
        type: String
    },
    "sent_on" : {
        type: Date,
        default: Date.now   // no () so it uses the time each document is saved, not when the server started
    },
    "former_staff_form_id": {
        type: Number
    }

});

const ExpireModel = mongoose.model(
    "Expired_Forms",
    expireFormSchema,
    "expired_forms"
)

module.exports = {
    ExpireModel
}
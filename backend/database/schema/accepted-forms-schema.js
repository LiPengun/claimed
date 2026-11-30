/*
    ACCEPTED FORMS SCHEMA
 */

const mongoose = require("mongoose");

/*
    SMALL SCHEMA.
    The documents sent to the accepted forms collection uses either client or staff submitted forms that uses their schema.
    This schema therefore doesn't need a lot of fields.
 */
const acceptedFormSchema = new mongoose.Schema({
    "_id" : {
        type: Number,
    },

    // For get requests of documents through ids.
    // MATCHING FIELD. When documents are matched.
    "document_type": {
        type: String
    },
    "matching_id": { // For getting documents of the same id. Should be maximum 2 per search.
        type: Number
    },
    "matched_with_document_id": { // For seeing which document this document was matched with from client/staff form collections.
        type: Number
    },
    "status" : {
        type: String
    },
    // Save the date and time when a matched record is created.
    "matched_on": {
        type: Date,
        default: Date.now
    }
});

const AcceptModel = mongoose.model(
    "Accepted_Forms",
    acceptedFormSchema,
    "accepted_forms"
);

module.exports = {
    AcceptModel
};


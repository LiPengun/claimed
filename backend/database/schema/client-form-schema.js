/*
    CLIENT FORM SCHEMA

    This schema is for lost item reports submitted by customers.
*/

const mongoose = require("mongoose");
const reportSchema = require("../schema/report-schema").reportSchema; // for the report schema

const clientFormSchema = new mongoose.Schema({
    "_id": {
        type: Number
    },
    "document_type": {
        type: String,
        default: "client_form"
    },
    "created_on": {
        type: Date,
        default: Date.now   // no () so it uses the time each document is saved, not when the server started
    },

    // MATCHING FIELDS. When documents are matched.
    "matching_id": { // For getting documents of the same id. Should be maximum 2 per search.
        type: Number
    },
    "matched_with_document_id": { // For seeing which document this document was matched with from client/staff form collections.
        type: Number
    },

    // REJECTING FIELDS.
    "non_matching_document_ids": {
        type: [Number]
    },

    "status": {
        type: String,
        default: "Not Found"
    },

    // For entering deletion timer.
    "to_be_deleted": {
        type: Boolean
    },

    // Save the date and time when a customer report is matched with a staff report.
    "matched_on": {
        type: Date
    },

    // report schema will be added to this schema
    ...reportSchema.obj
});

const ClientModel = mongoose.model(
    "Client_submitted_forms",
    clientFormSchema,
    "client_submitted_forms"
);

// Necessary for both schemas to have the same AcceptModel/RejectModel names.
const AcceptModel = mongoose.model(
    "Client_accepted_forms",
    clientFormSchema,
    "accepted_forms"
);


module.exports = {
    ClientModel,
    AcceptModel
};

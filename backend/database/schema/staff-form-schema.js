/*
    STAFF FORM SCHEMA

    This is only one item schema.
 */

const mongoose = require("mongoose");
const reportSchema = require("../schema/report-schema").reportSchema;

// Schema for the lost items. Consider it a blueprint. 
const staffFormSchema = new mongoose.Schema( {
    "_id": {
        type: Number
    },
    "document_type": {
        type: String,
        default: "staff_form"
    },
    "created_on": {
        type: Date,
    default: Date.now   // no () so it uses the time each document is saved, not when the server started
    },

    "staff_name": {
        type: String
    },
    "staff_id": {
        type: String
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
        default: "Found"
    },
    // Where the item is being kept, e.g. "Reception desk" (from the found item form).
    // Without these two fields MongoDB was silently dropping the answer.
    "storage_location": {
        type: String
    },
    "storage_location_other": {
        type: String
    },
    // When the owner collected it (set by "Mark as returned", PATCH /staff/item/:id/returned).
    "returned_date": {
        type: Date
    },

    // Keep the original reference number when an item expires.
    "former_staff_form_id": {
        type: Number
    },

    // Record when the item was moved to the expired collection.
    "sent_on": {
        type: Date,
        default: Date.now   // no () so it uses the time each document is saved, not when the server started
    },

    // Save when a staff report is matched with a customer report.
    "matched_on": {
        type: Date
    },

    // report schema will be added to this schema.
    ...reportSchema.obj
});

// Mongo type model that allows interactions with the database. Addresses the collection of the database.
const StaffModel = mongoose.model(
    "Staff_submitted_forms",
    staffFormSchema,
    "staff_submitted_forms"
);

// Necessary for both schemas to have the same AcceptModel/RejectModel names.
const AcceptModel = mongoose.model(
    "Accepted_forms",
    staffFormSchema,
    "accepted_forms"
);

const ExpireModel = mongoose.model(
    "Expire_forms",
    staffFormSchema,
    "expired_forms"
);

module.exports = {
    StaffModel,
    AcceptModel,
    ExpireModel
};

/*
    STAFF FORM SCHEMA

    This is only one item schema.
 */

const mongoose = require("mongoose");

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

    "category": {
        type: String,
        required: [true, "This is a required field"]
    },

    // DEVICE TYPE
    "device_type": {
        type: String
    },
    "device_type_other": {
        type: String
    },
    "device_brand": {
        type: String
    },
    "device_brand_other": {
        type: String
    },
    "device_model": {
        type: String
    },
    "device_colour": {
        type: String
    },
    "device_colour_other": {
        type: String
    },
    "device_has_case": {
        type: String
    },
    // Save the colour and design of the device case.
    "device_case_colour": {
        type: String
    },
    "device_case_design": {
        type: String
    },
    "device_case_other": {
        type: String
    },
    "device_lock_screen": {
        type: String
    },
    "device_lock_screen_other": {
        type: String
    },

    // WALLETS TYPE
    "wallet_type": {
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
    "wallet_material": {
        type: String
    },
    "wallet_material_other": {
        type: String
    },
    "wallet_design": {
        type: String
    },
    "wallet_design_other": {
        type: String
    },

    // KEYS TYPE
    "keys": {
        type: String
    },
    "keys_count": {
        type: String
    },
    "keys_keyring": {
        type: String
    },
    "keys_keyring_look": {
        type: String
    },
    "keys_keyring_look_other": {
        type: String
    },

    // BAG TYPE
    "bag_type": {
        type: String
    },
    "bag_type_other": {
        type: String
    },
    "bag_colour": {
        type: String
    },
    "bag_colour_other": {
        type: String
    },
    "bag_size": {
        type: String
    },
    "bag_design": {
        type: String
    },
    "bag_design_other": {
        type: String
    },
    "bag_brand": {
        type: String
    },
    "bag_brand_other": {
        type: String
    },

    // CLOTHING TYPE
    "clothing_type": {
        type: String
    },
    "clothing_type_other": {
        type: String
    },
    "clothing_colour": {
        type: String
    },
    "clothing_colour_other": {
        type: String
    },
    "clothing_size": {
        type: String
    },
    "clothing_design": {
        type: String
    },
    "clothing_design_other": {
        type: String
    },
    "clothing_brand": {
        type: String
    },
    "clothing_brand_other": {
        type: String
    },

    // HEADPHONES TYPE
    "headphones_type": {
        type: String
    },
    "headphones_type_other": {
        type: String
    },
    "headphones_brand": {
        type: String
    },
    "headphones_brand_other": {
        type: String
    },
    "headphones_colour": {
        type: String
    },
    "headphones_colour_other": {
        type: String
    },
    "headphones_has_case": {
        type: String
    },
    "headphones_case_colour": {
        type: String
    },

    // JEWELLERY TYPE
    "jewellery_type": {
        type: String
    },
    "jewellery_type_other": {
        type: String
    },
    "jewellery_colour": {
        type: String
    },
    "jewellery_colour_other": {
        type: String
    },
    "jewellery_style": {
        type: String
    },
    "jewellery_style_other": {
        type: String
    },

    // ID TYPE
    "id_type": {
        type: String
    },
    "id_type_other": {
        type: String
    },
    "id_issuer": {
        type: String
    },
    "id_in_holder": {
        type: String
    },
    "id_holder_description": {
        type: String
    },

    // OTHER ITEM TYPE
    "other_item_name": {
        type: String
    },
    "other_colour": {
        type: String
    },
    "other_colour_other": {
        type: String
    },
    "other_size": {
        type: String
    },
    "other_size_other": {
        type: String
    },
    "other_material": {
        type: String
    },
    "other_material_other": {
        type: String
    },

    // Stores any extra details that staff notice about the found item.
    // This uses the same field name as staff-report.html so the
    // additional details are not lost when the report is created.
    "other_features": {
        type: String
    },


    "image": {
        type: String
    },

    // VENUE INFORMATION
    "venue": {
        type: String,
        required: [true, "This is a required field. "]
    },
    "venueId": {
        type: String
    },
    "venue_location": {
        type: String
    },
    "venue_location_other": {
        type: String
    },

    // DATE AND TIME
    "date": {
        type: Date,
        required: [true, "This is a required field. "],
        // expires: "7d"
    },
    "time": {
        type: String
    },
    "time_period": {
        type: String
    },

    // ADDITIONAL INFORMATION
    "extra_details": {
        type: String
    },
    "email": {
        type: String,
        required: [true, "This is a required field. "]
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
    }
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

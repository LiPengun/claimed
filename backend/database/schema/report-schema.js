/*
    REPORT SCHEMA

    This is the schema for the report in its entirety.
    Any changes done to the report from the frontend must be also be done here.
 */

const mongoose = require("mongoose");

const reportSchema = new mongoose.Schema({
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

});

module.exports = {
    reportSchema
}
/*
    FORMS TO DELETE SCHEMA
 */

const mongoose = require("mongoose");

const formsToDeleteSchema = new mongoose.Schema({
    "id" : {
        type: Number
    }


});

const FormsToDeleteModel = mongoose.model(
    "Forms_to_delete",
    formsToDeleteSchema,
    "forms_to_delete"
)

module.exports = {
    FormsToDeleteModel
}
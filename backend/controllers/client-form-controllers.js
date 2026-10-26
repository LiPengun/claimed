/*
    CLIENT FORM CONTROLLERS.

    For handling forms sent by the client.
 */

const ClientForm = require("../database/schema/client-form-schema");
const generalControllers = require("../controllers/general-controllers");


const clientPostItem = async (request, response) => {
    try {
        console.log(request.body);
        // Gets the id of the first document.
        const mostRecentDocument = await ClientForm.findOne().sort({"_id": -1});
        const requestedBody = {
            "_id": 0,
            ...request.body
        };
        if (mostRecentDocument) { // If there's a document that exists.
            requestedBody._id = mostRecentDocument._id+1;
        }

        const item = await ClientForm.create(requestedBody);
        response.status(201).json({
            data: {
                "client_submitted_item": item
            }
        });
    }
    catch (error) {
        // console.log(error);
        response.status(404).json({
            message: error.message
        });
    }
}

module.exports = {
    clientPostItem
}


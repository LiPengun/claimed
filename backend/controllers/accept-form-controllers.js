const AcceptForm = require("../database/schema/accepted-forms-schema");

const getAllAcceptedForms = async (request, response) => {
    try {
        // Gets all forms from accepted array.
        const allAcceptedForms = await AcceptForm.AcceptModel.find().sort( {"matching_id": -1});

        if (!allAcceptedForms) {
            throw new Error ("No documents Found! ");
        }
        else {
            // Sends all documents of accepted forms.
            response.status(200).json({
                allAcceptedForms
            });

            console.log("Documents have been shown to the front page! ");
        }
    }
    catch (error) {
        console.log(error);

        // Sends json error.
        response.status(404).json({
            message: error.message
        });
    }
}

const getCertainAcceptedForms = async (request, response) => {
    try {
        // Gets document through aggregate matching, for documents sharing the matching id. Should be 2 documents per search.
        const certainAcceptedForms = await AcceptForm.AcceptModel.aggregate([{
            $match: {
                "matching_id": request.body.matching_id
            }
        }]);
        if (!certainAcceptedForms) {
            throw new Error ("No documents found! ");
        }
        else {
            response.status(200).json({
                certainAcceptedForms
            });
            console.log("Document has been shown to the front page! ");
        }
    }
    catch (error) {
        console.log(error);

        // Sends json error.
        response.status(404).json({
            message: error.message
        });
    }
}

module.exports = {
    getAllAcceptedForms,
    getCertainAcceptedForms
}
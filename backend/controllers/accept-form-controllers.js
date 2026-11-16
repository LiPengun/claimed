const AcceptForm = require("../database/schema/accepted-forms-schema");
const { isFromVenue } = require("../auth/require-login");

const getAllAcceptedForms = async (request, response) => {
    try {
        // Gets all forms from accepted array.
        // .lean() gives plain objects with EVERY field saved, including venue and venueId,
        // even though this model's schema is small and doesn't list them.
        const everyAcceptedForm = await AcceptForm.AcceptModel.find().sort( {"matching_id": -1}).lean();

        // Keep only the logged-in person's venue (request.account comes from requireLogin).
        const allAcceptedForms = everyAcceptedForm.filter(form => isFromVenue(form, request.account));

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
        const document = await AcceptForm.AcceptModel.findById(request.params.id);
        // Gets document through aggregate matching, for documents sharing the matching id. Should be 2 documents per search.
        const certainAcceptedForms = await AcceptForm.AcceptModel.aggregate([{
            $match: {
                "matching_id": document.matching_id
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

/*
    sets status of validated documents to return using the documents aggregated by "matching_id". 2 Documents are updated.
    requires "matching_id" field of the schema.
 */
const setReturned = async (request, response) => {
    try {
        const hasSetReturned = await AcceptForm.AcceptModel.updateMany({
                "matching_id": request.body.matching_id
            },
            {$set: {"status": "returned"}}
        );

        const message = "Items have been set to returned!"
        console.log(message);
        response.status(200).json({
            message
        });
    } catch (error) {
        console.log(error);
        response.status(404).json({
            message
        });

    }
}


module.exports = {
    getAllAcceptedForms,
    getCertainAcceptedForms,
    setReturned
}
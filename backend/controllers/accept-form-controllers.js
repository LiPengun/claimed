const AcceptForm = require("../database/schema/accepted-forms-schema");
const login = require("../auth/require-login");

const getAllAcceptedForms = async (request, response) => {
    try {
        // Gets all forms from accepted array.
        // .lean() gives plain objects with EVERY field saved, including venue and venueId,
        // even though this model's schema is small and doesn't list them.
        const everyAcceptedForm = await AcceptForm.AcceptModel.find().sort( {"matching_id": -1}).lean();

        // Keep only the logged-in person's venue (request.account comes from requireLogin).
        const allAcceptedForms = everyAcceptedForm.filter(form => login.isFromVenue(form, request.account));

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
        // .lean() keeps every saved field (venue, venueId), even ones this small schema doesn't list.
        const document = await AcceptForm.AcceptModel.findById(request.params.id).lean();

        // Staff only see their own venue's matches (request.account comes from requireLogin).
        if (!document || !login.isFromVenue(document, request.account)) {
            return response.status(404).json({
                message: "No documents found! "
            });
        }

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
    sets status of matched documents to return using the documents aggregated by "matching_id". 2 Documents are updated.
    requires "matching_id" field of the schema.
 */
/*
    SET RETURNED STATUS.
    Needs json request fields:
    {
        "matching_id": Number,
    }
    This field can be seen from the matched reports.
 */
// (The "Mark as returned" button uses PATCH /staff/item/:id/returned instead, which also updates the item and report.)
const setReturned = async (request, response) => {
    try {
        // Get the matching ID sent by the frontend.
        const matchingId = (request.body || {}).matching_id;

        // Find both reports that belong to this match.
        const pair = await AcceptForm.AcceptModel.find({
            "matching_id": matchingId
        }).lean();

        // Check that the reports exist and belong to the logged-in staff member's venue.
        // Staff should not be able to update reports belonging to another venue.
        if (pair.length === 0 || !pair.every(form => login.isFromVenue(form, request.account))) {
            return response.status(404).json({
                message: "No documents found!"
            });
        }

        // Mark the matched reports as returned.
        await AcceptForm.AcceptModel.updateMany(
            { "matching_id": matchingId },
            { $set: { "status": "returned" } }
        );

        // Send a success message after the database update finishes.
        const message = "Items have been set to returned!";
        console.log(message);

        return response.status(200).json({
            message: message
        });

    } catch (error) {
        // Log the error so we can investigate what went wrong.
        console.error("Error setting matched items to returned:", error);

        // Send an error response without exposing internal error details.
        return response.status(500).json({
            message: "Failed to mark items as returned."
        });
    }
};

module.exports = {
    getAllAcceptedForms,
    getCertainAcceptedForms,
    setReturned
};
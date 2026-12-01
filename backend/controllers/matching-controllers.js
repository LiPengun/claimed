/*
    MATCHING CONTROLLERS

    For handling the matching process after a form by a client has been sent and matching/comparison is needed.
 */

// Schema
const StaffForm = require("../database/schema/staff-form-schema");
const ClientForm = require("../database/schema/client-form-schema");
const AcceptForm = require("../database/schema/accepted-forms-schema");

/*
    Have the matching function be called when client/staff gets a single request.
    The matching function calls all forms from the opposite collection; Client->Staff. Staff->Client.
    A matching will occur through increasing points for each report comparison.
    A list of documents in descending order will be shown, from the highest points to lowest.

    Performance? Dependent on how many documents are on the collection.
    The larger the collection, the slower it would get.
 */
async function doDocumentMatches(document, ClassModel) {
    try {
        // Older reports without a venue ID cannot be matched safely.
        // This prevents reports from different venues with the same name
        // from being matched together.
        if (!document.venueId) {
            return [];
        }

        // Only gets documents fit within the aggregation. Aggregation grabs documents through certain fields.
        const allOppositeDocuments = await ClassModel.aggregate([
            {
                $match: {
                    // Category is a necessity. After that, only gets the specific type documents (only phones, only wallets, or otherwise).
                    // "Other item name" type is excluded because it is too broad.
                    "category": document.category,

                    // Automatically ignores other types if they're null.
                    "device_type": document.device_type,
                    "wallet_type": document.wallet_type,
                    "keys": document.keys,
                    "bag_type": document.bag_type,
                    "clothing_type": document.clothing_type,
                    "headphones_type": document.headphones_type,
                    "jewellery_type": document.jewellery_type,
                    "id_type": document.id_type,

                    // Only match reports belonging to the same venue.
                    // Use the unique venue ID instead of the venue name.
                    "venueId": document.venueId,

                    // Excludes all documents that have a rejected id number matching the document's id field.
                    "non_matching_document_ids": {$not: {$elemMatch: {$eq : document._id} }}
                }
            },
        ]);

        // Gets the keys of the schema.
        const schemaKeys = Object.keys(document.schema.paths);

        // For comparing each property in object. matchingPoints is the measurement for the matching.
        let matchingPoints = 0;
        let oppositeDocument;

        for (let i = 0; i < allOppositeDocuments.length; i++) {
            oppositeDocument = allOppositeDocuments[i];

            // Make sure the id are not the same. They should not be a field to be compared.
            document._id === oppositeDocument._id ? matchingPoints = -1 : matchingPoints = 0;

            // An array holding all fields that matched with the inspected document.
            let matchedWith = [];
            let j = 0;

            // Checks each key of the schema.
            schemaKeys.forEach((key) => {
                // If key exists, and compares property of two documents.
                if (document[key] && (document[key] === oppositeDocument[key])) {

                    // Giving weight to points. May not be necessary if points are equal.
                    switch (key) {
                        case ("category") :
                            matchingPoints += 20;
                            break;
                        case ("venue") :
                            matchingPoints += 20;
                            break;
                        default: matchingPoints += 2;
                    }

                    // Adds what fields are matched into an array.
                    matchedWith[j] = key;
                    j++;
                }
            });

            // Adds matched with as an array property for the document.
            allOppositeDocuments[i].matched_with = matchedWith;

            // Adds points as a property to each object of document array. Casually adding new property to an object sure is convenient.
            allOppositeDocuments[i].similarity = matchingPoints;
        }

        // Sorts by the similarity property in descending order.
        await allOppositeDocuments.sort(function (a, b) {
            return b.similarity - a.similarity;
        });

        return allOppositeDocuments;
    }
    catch (error) {
        console.log(error);
        return error;
    }
}

// ==========================================================
// Match Documents
// ==========================================================
async function matchDocuments(clientDocument, staffDocument) {
    try {
        // Needed to stringify then parse document into json object. This is because
        // using the document object returned from the model.find() as parameter makes the create function do some weird querying instead of inserting.
        staffDocument = JSON.parse(JSON.stringify(staffDocument));
        clientDocument = JSON.parse(JSON.stringify(clientDocument));

        const recentDocument = await AcceptForm.AcceptModel.findOne()
            .sort({ "matching_id": -1 });

        const id = recentDocument ? recentDocument.matching_id+1 : 0;

        // adds id correlation/sharing that connects both. Attribute can be used for querying to find the same matched documents through shared id.
        staffDocument.matching_id = id;
        clientDocument.matching_id = id;

        staffDocument.status = "matched";
        clientDocument.status = "matched";

        // Record when these two reports were matched.
        // Both reports should have the same matching date and time.
        const matchedOn = new Date();

        staffDocument.matched_on = matchedOn;
        clientDocument.matched_on = matchedOn;

        // _id field of documents are unaffected to keep documents from being duplicated. Ideally there should only be 2 connected documents.
        // For document id from the previous collection they were in.
        staffDocument.matched_with_document_id = clientDocument._id;
        clientDocument.matched_with_document_id = staffDocument._id;

        // Sends the objects to the same accepted_forms collection.
        await StaffForm.AcceptModel.create(staffDocument);
        await ClientForm.AcceptModel.create(clientDocument);

        // Deletes the items from the respective collections. COMMENT THEM if you want to keep them on collection.
        //await StaffForm.StaffModel.findByIdAndDelete(staffDocument._id);
        //await ClientForm.ClientModel.findByIdAndDelete(clientDocument._id);

        console.log(staffDocument);
        console.log(clientDocument);
        console.log("Documents successfully sent to accepted collection. ");

        // Return the matching ID that was assigned to both reports.
        // The staff controller can use this exact reference instead
        // of searching for the newest match in the database.
        return { matchingId: id };
    }
    catch (error) {
        console.log(error);
        console.error("Failed to have documents set as matched. ");

        return false;
    }
}

// The actual functionality to making the two documents "reject" each other, by adding each other's _id into their "non_matching_document_ids" array.
async function makeIncompatible (clientDocument, staffDocument) {
    try {
        staffDocument = JSON.parse(JSON.stringify(staffDocument));
        clientDocument = JSON.parse(JSON.stringify(clientDocument));

        let hasValue = false;

        const staffLength = staffDocument.non_matching_document_ids.length;
        const clientLength = clientDocument.non_matching_document_ids.length;
        for (let i = 0; i<staffLength; i++) {
            if (staffDocument.non_matching_document_ids[i] === clientDocument._id) {
                hasValue = true;
                break;
            }
        }
        if (hasValue===false) {staffDocument.non_matching_document_ids[staffLength] = clientDocument._id;}

        hasValue = false;
        for (let i = 0; i<clientLength; i++) {
            if (clientDocument.non_matching_document_ids[i] === staffDocument._id) {
                hasValue = true;
                break;
            }
        }
        console.log(hasValue);
        if (hasValue === false) {clientDocument.non_matching_document_ids[clientLength] = staffDocument._id;}

        console.log(staffDocument);
        console.log(clientDocument);
        const isUpdated = await StaffForm.StaffModel.findByIdAndUpdate(staffDocument._id, staffDocument);
        const isAlsoUpdated = await ClientForm.ClientModel.findByIdAndUpdate(clientDocument._id, clientDocument);

        return !!(isUpdated && isAlsoUpdated);
    }
    catch (error) {
        console.log(error);
        return false;
    }
}

// ==========================================================
// All matches for one venue (used by staff/matches.html)
// ==========================================================

// Fields that aren't real item answers, so they don't count towards the match %.
// (Same list as NOT_ANSWERS in frontend/js/staff-item-details.js, so both pages show the same %.)
const NOT_ANSWERS = ["_id", "__v", "category", "venue", "venueId", "email", "staff_name", "staff_id",
    "image", "date", "time", "time_period", "extra_details", "matched_with_document_id", "to_be_deleted",
    "document_type", "matching_id", "non_matching_document_ids", "status",
    "storage_location", "storage_location_other", "returned_date"];

// Match %: how many of the found item's answers the lost report has the same.
function getMatchScore(item, matchedFields) {
    // The item's own answers (not the "_other" text boxes)
    const itemAnswers = Object.keys(item).filter(field =>
        !NOT_ANSWERS.includes(field) && !field.endsWith("_other") &&
        typeof item[field] === "string" && item[field] !== ""
    );

    if (itemAnswers.length === 0) {
        return 0;
    }

    const matched = matchedFields.filter(field => itemAnswers.includes(field));
    return Math.round(matched.length / itemAnswers.length * 100);
}

// Has this item/report already been confirmed with something?
function isAlreadyMatched(document) {
    return document.status === "matched" ||
        (document.matched_with_document_id !== undefined && document.matched_with_document_id !== null);
}

/*
    Finds every suggested match at a venue.
    For each found item that hasn't been matched yet, it runs doDocumentMatches
    against the lost reports, then turns the results into pairs:
        { score, matched_with, item, report }
    Best match first. Rejected pairs never come back (doDocumentMatches skips them).
*/
async function getVenueMatches(venueFilter) {
    const items = await StaffForm.StaffModel.find(venueFilter);
    const pairs = [];

    for (const item of items) {
        if (isAlreadyMatched(item)) continue;

        const reports = await doDocumentMatches(item, ClientForm.ClientModel);

        // doDocumentMatches gives back an error (not a list) if something went wrong
        if (!Array.isArray(reports)) continue;

        // Plain object version of the item, so it can be sent as JSON
        const plainItem = item.toObject();

        for (const report of reports) {
            if (isAlreadyMatched(report)) continue;

            const matchedFields = report.matched_with || [];

            pairs.push({
                score: getMatchScore(plainItem, matchedFields),
                matched_with: matchedFields,
                item: plainItem,
                report: report
            });
        }
    }

    // Best match first
    pairs.sort((a, b) => b.score - a.score);

    return pairs;
}

module.exports = {
    doDocumentMatches,
    matchDocuments,
    makeIncompatible,
    getVenueMatches
}

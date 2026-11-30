/*
    GENERAL CONTROLLERS

    This is a bit of a general page. Until functionality (or the page) becomes more focused, we can have most of the frontend functionality here.
    Like front page controllers only, Auth/Privileges controllers, until there's a need to put them elsewhere.

    As such, this page may feel "temporary".
    Functionality here may be allocated to another controllers page if there's a need.

 */

const fs = require("fs");
const path = require("path");
//const homePage = fs.readFileSync("../frontend/home.html", "utf-8");

// file path looks like this lol /group19/frontend/home.html (after back pedaling /controllers and /backend into root).
const homePage = fs.readFileSync(path.join(__dirname, "../../frontend/home.html"), "utf-8");
// console.log(path.join(__dirname, "../../frontend/"));

const upload = require("../uploads/photo-upload"); // Handles photos uploaded with the staff found-item form.
const login = require("../auth/require-login");
const StaffForm = require("../database/schema/staff-form-schema");
const ClientForm = require("../database/schema/client-form-schema");

// Sending homepage functionality.
const getHome = (request, response) =>{
    response.status(200);
    response.setHeader("Content-Type", "text/html");
    response.end(homePage);
}

/*  Page document array pagination. Limits how many objects are shown at a time.
    index is the parameter of the page.
    limit is the total amount of objects to be shown.
    startingIndex refers to the actual start index of an array.

    eg.
    Array size = 50.
    limit = 10.
    index = 0.
    startingIndex = index*limit; which is 0.
    if index = 1, startingIndex = 10.

    A for loop will take place getting the values within array from startingIndex to startingIndex+limit.
    All values put into a new array. This array (newDocuments) is a subset of the bigger array (allDocuments).
 */
async function paginateDocuments(allDocuments, limit = 10, index = 0) {
    try {
        // Necessary parameters.
        if (!allDocuments) {
            throw new Error ("Parameters needed!");
        }
        else {
            let newDocuments = [];
            const startingIndex = index*limit;

            // Puts all values of big array within startingIndex to startingIndex+limit, into new array.
            for (let i=0; i<limit; i++) {
                // When array limit is reached, break loop.
                if (!allDocuments[startingIndex+i]) {
                    break;
                }
                newDocuments[i] = allDocuments[startingIndex+i];
            }

            return newDocuments;
        }
    }
    catch (error) {
        console.log(error);
        return error;
    }
}

// Process the customer's form answers and optional photo
// before passing the report to the customer controller.
function customerPhotoUpload(req, res, next) {

    // Reuse the existing Multer configuration so customer
    // and staff photos follow the same upload restrictions.
    upload.single("image")(req, res, function (error) {

        // Return a JSON error if Multer rejects the photo,
        // instead of sending an HTML error page.
        if (error) {

            // Give the customer a clear message if their
            // photograph exceeds the maximum allowed size.
            if (error.code === "LIMIT_FILE_SIZE") {
                return res.status(400).json({
                    message: "The photo must be 5 MB or smaller."
                });
            }

            return res.status(400).json({
                message: "Please upload one valid JPG, PNG or WebP image."
            });
        }

        // Continue to the controller once the form answers
        // and optional photograph have been processed.
        next();
    });
}

// Only logged-in venue accounts can access uploaded photographs.
const viewUploadedPhoto = async (req, res) => {
    try {
        const filename = req.params.filename;

        // Only allow UUID filenames with supported image extensions.
        // This prevents people from requesting JavaScript files
        // or accessing files outside the uploads directory.
        const validFilename = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}\.(jpg|jpeg|png|webp)$/i;

        if (!validFilename.test(filename)) {
            return res.status(404).json({
                message: "Photo not found."
            });
        }

        // Build the same image path that is saved in the reports.
        const imagePath = "/uploads/" + filename;

        // Only search reports belonging to the logged-in venue.
        // Knowing another photograph's filename is not enough
        // to gain access to it.
        const photoQuery = {
            ...login.venueQuery(req.account),
            image: imagePath
        };

        // Check the original reports as well as accepted and expired
        // reports because photographs may still be needed later.
        const reports = await Promise.all([
            StaffForm.StaffModel.exists(photoQuery),
            ClientForm.ClientModel.exists(photoQuery),
            StaffForm.AcceptModel.exists(photoQuery),
            StaffForm.ExpireModel.exists(photoQuery)
        ]);

        // If none of this venue's reports contain the photograph,
        // do not allow the account to access the file.
        if (!reports.some(report => report !== null)) {
            return res.status(404).json({
                message: "Photo not found."
            });
        }

        // Locate the photograph inside the backend uploads folder.
        const filePath = path.join(__dirname, "../uploads", filename);

        // Prevent private photographs from being publicly cached
        // or interpreted as a different type of file.
        res.setHeader("Cache-Control", "private, no-store");
        res.setHeader("X-Content-Type-Options", "nosniff");

        // Send the photograph only after checking venue ownership.
        return res.sendFile(filePath, function (error) {
            if (error && !res.headersSent) {
                return res.status(404).json({
                    message: "Photo not found."
                });
            }

            if (error) {
                res.end();
            }
        });

    } catch (error) {
        console.error("Error retrieving photograph:", error);

        return res.status(500).json({
            message: "Could not retrieve photograph."
        });
    }
}

module.exports = {
    getHome,
    paginateDocuments,
    customerPhotoUpload,
    viewUploadedPhoto
}


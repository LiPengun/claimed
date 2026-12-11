const upload = require("../uploads/photo-upload"); // Handles photos uploaded with the staff found-item form.
const login = require("../auth/require-login");
const StaffForm = require("../database/schema/staff-form-schema");
const ClientForm = require("../database/schema/client-form-schema");
const path = require("path");

// Process the form answers and optional photo for both staff
// and customer reports before passing them to their controllers.
function reportPhotoUpload(req, res, next) {

    // Reuse the existing Multer configuration so customer
    // and staff photos follow the same upload restrictions.
    upload.single("image")(req, res, function (error) {

        // Return a JSON error if Multer rejects the photo,
        // instead of sending an HTML error page.
        if (error) {

            // Give the user a clear message if their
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
    reportPhotoUpload,
    viewUploadedPhoto
}
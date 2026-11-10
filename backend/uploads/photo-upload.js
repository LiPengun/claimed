
const multer = require("multer");
const path = require("path");
const crypto = require("crypto");

// Set where the uploaded photos will be saved.
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, __dirname);
    },

    filename: function (req, file, cb) {
        // Give each photo a different name so files don't overwrite each other.
        const extension = path.extname(file.originalname).toLowerCase();
        const filename = crypto.randomUUID() + extension;

        cb(null, filename);
    }
});

// Check what type of photo the staff member uploaded.
function fileFilter(req, file, cb) {
    const allowedTypes = [
        "image/jpeg",
        "image/png",
        "image/webp"
    ];

    // Only accept JPG, PNG and WebP files.
    if (allowedTypes.includes(file.mimetype)) {
        cb(null, true);
    } else {
        cb(new Error("Only JPG, PNG and WebP images are allowed."));
    }
}

// Set up Multer with the storage, file types and size limit.
const upload = multer({
    storage: storage,
    fileFilter: fileFilter,
    limits: {
        fileSize: 5 * 1024 * 1024 // Maximum photo size is 5 MB.
    }
});

module.exports = upload;


const multer = require("multer");
const path = require("path");
const crypto = require("crypto");
const fs = require("fs");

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




// Check the actual file contents to identify the image format.
async function isValidImage(filePath) {
    const file = await fs.promises.open(filePath, "r");

    try {
        const buffer = Buffer.alloc(12);
        const { bytesRead } = await file.read(buffer, 0, 12, 0);

        // Check for a JPEG image.
        const isJpeg = bytesRead >= 3 &&
            buffer.subarray(0, 3).equals(Buffer.from([0xFF, 0xD8, 0xFF]));

        // Check for a PNG image.
        const isPng = bytesRead >= 8 &&
            buffer.subarray(0, 8).equals(
                Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
            );

        // Check for a WebP image.
        const isWebp = bytesRead >= 12 &&
            buffer.toString("ascii", 0, 4) === "RIFF" &&
            buffer.toString("ascii", 8, 12) === "WEBP";

        return isJpeg || isPng || isWebp;
    } finally {
        await file.close();
    }
}


module.exports = upload;
module.exports.isValidImage = isValidImage;


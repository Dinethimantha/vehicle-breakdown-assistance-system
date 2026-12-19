
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");

const uploadDirectory = path.join(
    __dirname,
    "../uploads/provider-verification"
);

if (!fs.existsSync(uploadDirectory)) {
    fs.mkdirSync(uploadDirectory, { recursive: true });
}

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadDirectory);
    },

    filename: (req, file, cb) => {
        const extension = path.extname(file.originalname).toLowerCase();
        const filename = `${crypto.randomUUID()}${extension}`;

        cb(null, filename);
    }
});

const allowedMimeTypes = [
    "image/jpeg",
    "image/png",
    "application/pdf"
];

const fileFilter = (req, file, cb) => {
    if (!allowedMimeTypes.includes(file.mimetype)) {
        return cb(
            new Error("Only JPG, PNG and PDF documents are allowed.")
        );
    }

    cb(null, true);
};

const upload = multer({
    storage,
    fileFilter,
    limits: {
        fileSize: 5 * 1024 * 1024,
        files: 3
    }
});

const uploadProviderVerificationDocuments = upload.fields([
    {
        name: "nicDocument",
        maxCount: 1
    },
    {
        name: "drivingLicenceDocument",
        maxCount: 1
    },
    {
        name: "businessRegistrationDocument",
        maxCount: 1
    }
]);

module.exports = {
    uploadProviderVerificationDocuments,
    uploadDirectory
};

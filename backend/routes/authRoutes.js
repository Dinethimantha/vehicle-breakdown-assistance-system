
const express = require("express");

const router = express.Router();

const {
    registerProvider,
    resubmitProviderVerification,
    registerCustomer,
    loginUser,
    getMyProfile,
    updateMyProfile,
    changePassword
} = require("../controllers/authController");

const {
    uploadProviderVerificationDocuments
} = require("../middleware/providerVerificationUpload");

const { protect } = require("../middleware/authMiddleware");

// Provider Document Upload Middleware
const handleProviderDocumentUpload = (req, res, next) => {
    uploadProviderVerificationDocuments(req, res, (error) => {
        if (error) {
            return res.status(400).json({
                success: false,
                message: error.code === "LIMIT_FILE_SIZE"
                    ? "Each document must be smaller than 5MB."
                    : error.message
            });
        }

        next();
    });
};

// Provider Registration
router.post(
    "/register",
    handleProviderDocumentUpload,
    registerProvider
);

// Provider Verification Resubmission
router.patch(
    "/resubmit-verification",
    protect,
    handleProviderDocumentUpload,
    resubmitProviderVerification
);

// Customer Registration
router.post("/register/customer", registerCustomer);

// Login
router.post("/login", loginUser);

// Profile Routes
router.get("/me", protect, getMyProfile);
router.patch("/profile", protect, updateMyProfile);
router.patch("/change-password", protect, changePassword);

module.exports = router;

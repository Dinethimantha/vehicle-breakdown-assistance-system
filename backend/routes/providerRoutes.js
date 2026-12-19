
const express = require("express");
const router = express.Router();

const {
    createOrUpdateProviderProfile,
    getMyProviderProfile,
    updateAvailability
} = require("../controllers/providerController");

const { protect, requireVerifiedProvider } = require("../middleware/authMiddleware");
const { authorize } = require("../middleware/roleMiddleware");

router.use(protect, authorize("provider"));

// Pending and rejected providers can manage their business profile.
router.post("/profile", createOrUpdateProviderProfile);

router.get("/profile", getMyProviderProfile);

// Only verified and admin-approved providers can change availability.
router.patch(
    "/availability",
    requireVerifiedProvider,
    updateAvailability
);

module.exports = router;

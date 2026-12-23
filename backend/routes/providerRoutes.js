
const express = require("express");
const router = express.Router();

const {
    createOrUpdateProviderProfile,
    getMyProviderProfile,
    updateAvailability,
    getPublicProviders
} = require("../controllers/providerController");

const {
    startProviderTracking,
    updateProviderLocation,
    stopProviderTracking,
    markProviderArrived
} = require("../controllers/providerLocationController");

const {
    protect,
    requireVerifiedProvider
} = require("../middleware/authMiddleware");

const { authorize } = require("../middleware/roleMiddleware");

// Public route - registered and verified service providers
router.get("/public", getPublicProviders);

// Provider-only routes
router.use(protect, authorize("provider"));

router.post("/profile", createOrUpdateProviderProfile);
router.get("/profile", getMyProviderProfile);

router.patch(
    "/availability",
    requireVerifiedProvider,
    updateAvailability
);

// Provider Live GPS Tracking
router.post(
    "/tracking/start",
    requireVerifiedProvider,
    startProviderTracking
);

router.patch(
    "/tracking/location",
    requireVerifiedProvider,
    updateProviderLocation
);

router.patch(
    "/tracking/stop",
    requireVerifiedProvider,
    stopProviderTracking
);

router.patch(
    "/tracking/arrived",
    requireVerifiedProvider,
    markProviderArrived
);

module.exports = router;

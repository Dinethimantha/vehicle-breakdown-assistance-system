
const express = require("express");
const router = express.Router();

const {
    createOrUpdateProviderProfile,
    getMyProviderProfile,
    updateAvailability
} = require("../controllers/providerController");

const { protect } = require("../middleware/authMiddleware");
const { authorize } = require("../middleware/roleMiddleware");

router.use(protect, authorize("provider"));

router.post("/profile", createOrUpdateProviderProfile);

router.get("/profile", getMyProviderProfile);

router.patch("/availability", updateAvailability);

module.exports = router;

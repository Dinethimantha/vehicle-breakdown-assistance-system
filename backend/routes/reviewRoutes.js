
const express = require("express");
const router = express.Router();

const {
    createReview,
    getProviderReviews
} = require("../controllers/reviewController");

const { protect } = require("../middleware/authMiddleware");
const { authorize } = require("../middleware/roleMiddleware");

// Guest customer review
router.post("/", createReview);

// Registered customer review
router.post("/customer", protect, authorize("customer"), createReview);

// Get reviews by service provider
router.get("/provider/:providerId", getProviderReviews);

module.exports = router;


const express = require("express");
const router = express.Router();

const {
    createReview,
    getProviderReviews
} = require("../controllers/reviewController");

// Submit customer review
router.post("/", createReview);

// Get reviews by service provider
router.get("/provider/:providerId", getProviderReviews);

module.exports = router;

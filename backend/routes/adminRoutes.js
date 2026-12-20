
const express = require("express");
const router = express.Router();

const {
    getPendingProviders,
    getAllProviders,
    getAllCustomers,
    getAllBookings,
    getProviderVerificationDocument,
    verifyProviderDocuments,
    rejectProviderVerification,
    approveProvider,
    rejectProvider,
    activateProvider,
    deactivateProvider,
    confirmBookingPayment
} = require("../controllers/adminController");

const { getAllReviews } = require("../controllers/reviewController");

const { protect } = require("../middleware/authMiddleware");
const { authorize } = require("../middleware/roleMiddleware");

router.use(protect, authorize("admin"));

router.get("/providers/pending", getPendingProviders);
router.get("/providers", getAllProviders);
router.get("/customers", getAllCustomers);
router.get("/bookings", getAllBookings);

// Customer reviews
router.get("/reviews", getAllReviews);

// Provider verification documents
router.get(
    "/providers/:id/verification/documents/:documentType",
    getProviderVerificationDocument
);

// Verify or reject provider documents
router.patch(
    "/providers/:id/verification/verify",
    verifyProviderDocuments
);

router.patch(
    "/providers/:id/verification/reject",
    rejectProviderVerification
);

// Provider account management
router.patch("/providers/:id/approve", approveProvider);
router.patch("/providers/:id/reject", rejectProvider);
router.patch("/providers/:id/activate", activateProvider);
router.patch("/providers/:id/deactivate", deactivateProvider);

// Confirm customer booking payment
router.patch(
    "/bookings/:id/confirm-payment",
    confirmBookingPayment
);

module.exports = router;

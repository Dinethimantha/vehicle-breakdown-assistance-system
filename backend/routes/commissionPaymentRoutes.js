
const express = require("express");
const router = express.Router();

const {
    getProviderCommissionSummary,
    getProviderCommissionPayments,
    submitCommissionPayment,
    getAllCommissionPayments,
    reviewCommissionPayment,
    viewCommissionPaymentReceipt
} = require("../controllers/commissionPaymentController");

const {
    protect,
    requireVerifiedProvider
} = require("../middleware/authMiddleware");

const { authorize } = require("../middleware/roleMiddleware");

const {
    uploadCommissionReceipt
} = require("../middleware/commissionPaymentUpload");

// Provider routes
router.get(
    "/provider/summary",
    protect,
    authorize("provider"),
    requireVerifiedProvider,
    getProviderCommissionSummary
);

router.get(
    "/provider/history",
    protect,
    authorize("provider"),
    requireVerifiedProvider,
    getProviderCommissionPayments
);

router.post(
    "/provider/submit",
    protect,
    authorize("provider"),
    requireVerifiedProvider,
    uploadCommissionReceipt,
    submitCommissionPayment
);

// Admin routes
router.get(
    "/admin",
    protect,
    authorize("admin"),
    getAllCommissionPayments
);

router.patch(
    "/admin/:id/review",
    protect,
    authorize("admin"),
    reviewCommissionPayment
);

// Secure receipt viewing
router.get(
    "/:id/receipt",
    protect,
    authorize("admin", "provider"),
    viewCommissionPaymentReceipt
);

module.exports = router;

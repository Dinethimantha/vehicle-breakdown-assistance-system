
const express = require("express");
const router = express.Router();

const {
    initiatePayment,
    handlePaymentNotification
} = require("../controllers/paymentController");

const { protect } = require("../middleware/authMiddleware");
const { authorize } = require("../middleware/roleMiddleware");

// Customer payment initiation
router.post(
    "/initiate",
    protect,
    authorize("customer"),
    initiatePayment
);

// PayHere server notification
// This route must remain public because PayHere calls it directly.
router.post(
    "/notify",
    handlePaymentNotification
);

module.exports = router;

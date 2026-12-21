
const express = require("express");
const router = express.Router();

const {
    createGuestBooking,
    createCustomerBooking,
    getCustomerBookingHistory,
    getCustomerBookingDetails,
    trackGuestBooking,
    findNearbyProviders,
    sendBookingRequest,
    getProviderBookingRequests
} = require("../controllers/bookingController");

const {
    acceptBookingRequest,
    rejectBookingRequest,
    updateBookingStatus,
    confirmManualPayment
} = require("../controllers/providerBookingController");

const {
    getCustomerProviderLocation
} = require("../controllers/providerLocationController");

const {
    protect,
    requireVerifiedProvider
} = require("../middleware/authMiddleware");

const { authorize } = require("../middleware/roleMiddleware");

// Guest booking routes
router.post("/", createGuestBooking);
router.post("/track", trackGuestBooking);
router.get("/nearby-providers", findNearbyProviders);
router.post("/send-request", sendBookingRequest);

// Registered customer booking routes
router.post(
    "/customer",
    protect,
    authorize("customer"),
    createCustomerBooking
);

router.get(
    "/customer/history",
    protect,
    authorize("customer"),
    getCustomerBookingHistory
);

router.get(
    "/customer/:id",
    protect,
    authorize("customer"),
    getCustomerBookingDetails
);

router.get(
    "/customer/:id/live-tracking",
    protect,
    authorize("customer"),
    getCustomerProviderLocation
);

router.post(
    "/customer/send-request",
    protect,
    authorize("customer"),
    sendBookingRequest
);

// Provider booking routes
router.get(
    "/provider/requests",
    protect,
    authorize("provider"),
    requireVerifiedProvider,
    getProviderBookingRequests
);

router.patch(
    "/provider/requests/:bookingId/accept",
    protect,
    authorize("provider"),
    requireVerifiedProvider,
    acceptBookingRequest
);

router.patch(
    "/provider/requests/:bookingId/reject",
    protect,
    authorize("provider"),
    requireVerifiedProvider,
    rejectBookingRequest
);

router.patch(
    "/provider/requests/:bookingId/status",
    protect,
    authorize("provider"),
    requireVerifiedProvider,
    (req, res, next) => {
        console.log("STATUS ROUTE HIT");
        next();
    },
    updateBookingStatus
);

router.patch(
    "/provider/requests/:bookingId/confirm-payment",
    protect,
    authorize("provider"),
    requireVerifiedProvider,
    confirmManualPayment
);

module.exports = router;

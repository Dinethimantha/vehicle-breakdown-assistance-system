
const express = require("express");
const router = express.Router();

const {
    createGuestBooking,
    trackGuestBooking,
    findNearbyProviders,
    sendBookingRequest,
    getProviderBookingRequests
} = require("../controllers/bookingController");

const {
    acceptBookingRequest,
    rejectBookingRequest,
    updateBookingStatus
} = require("../controllers/providerBookingController");

const { protect } = require("../middleware/authMiddleware");
const { authorize } = require("../middleware/roleMiddleware");

// Guest booking routes
router.post("/", createGuestBooking);
router.post("/track", trackGuestBooking);
router.get("/nearby-providers", findNearbyProviders);
router.post("/send-request", sendBookingRequest);

// Provider booking routes
router.get(
    "/provider/requests",
    protect,
    authorize("provider"),
    getProviderBookingRequests
);

router.patch(
    "/provider/requests/:bookingId/accept",
    protect,
    authorize("provider"),
    acceptBookingRequest
);

router.patch(
    "/provider/requests/:bookingId/reject",
    protect,
    authorize("provider"),
    rejectBookingRequest
);

router.patch(
    "/provider/requests/:bookingId/status",
    protect,
    authorize("provider"),
    updateBookingStatus
);

module.exports = router;

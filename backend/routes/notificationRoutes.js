
const express = require("express");
const router = express.Router();

const {
    getMyNotifications,
    getUnreadNotificationCount,
    markNotificationAsRead,
    markAllNotificationsAsRead
} = require("../controllers/notificationController");

const { protect } = require("../middleware/authMiddleware");

router.use(protect);

// Get unread notification count
router.get("/unread-count", getUnreadNotificationCount);

// Mark all notifications as read
router.patch("/read-all", markAllNotificationsAsRead);

// Get logged-in user's notifications
router.get("/", getMyNotifications);

// Mark one notification as read
router.patch("/:id/read", markNotificationAsRead);

module.exports = router;

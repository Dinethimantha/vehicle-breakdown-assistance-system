
const mongoose = require("mongoose");
const Notification = require("../models/Notification");

// Get logged-in user's notifications
const getMyNotifications = async (req, res) => {
    try {
        const {
            isRead,
            page = 1,
            limit = 10
        } = req.query;

        const pageNumber = Math.max(1, parseInt(page, 10) || 1);
        const limitNumber = Math.min(
            100,
            Math.max(1, parseInt(limit, 10) || 10)
        );

        const filter = {
            recipient: req.user._id,
            recipientRole: req.user.role
        };

        if (isRead !== undefined) {
            if (!["true", "false"].includes(isRead)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid read status."
                });
            }

            filter.isRead = isRead === "true";
        }

        const totalRecords = await Notification.countDocuments(filter);

        const notifications = await Notification.find(filter)
            .populate("relatedBooking", "bookingNumber status")
            .populate("relatedCommission", "commissionAmount paymentStatus")
            .sort({ createdAt: -1 })
            .skip((pageNumber - 1) * limitNumber)
            .limit(limitNumber)
            .lean();

        return res.status(200).json({
            success: true,
            message: "Notifications retrieved successfully.",
            pagination: {
                currentPage: pageNumber,
                totalPages: Math.ceil(totalRecords / limitNumber),
                totalRecords,
                limit: limitNumber
            },
            count: notifications.length,
            notifications
        });

    } catch (error) {
        console.error("Get My Notifications Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to retrieve notifications."
        });
    }
};

// Get unread notification count
const getUnreadNotificationCount = async (req, res) => {
    try {
        const unreadCount = await Notification.countDocuments({
            recipient: req.user._id,
            recipientRole: req.user.role,
            isRead: false
        });

        return res.status(200).json({
            success: true,
            message: "Unread notification count retrieved successfully.",
            unreadCount
        });

    } catch (error) {
        console.error("Get Unread Notification Count Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to retrieve unread notification count."
        });
    }
};

// Mark one notification as read
const markNotificationAsRead = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid notification ID."
            });
        }

        const notification = await Notification.findOneAndUpdate(
            {
                _id: id,
                recipient: req.user._id,
                recipientRole: req.user.role,
                isRead: false
            },
            {
                $set: {
                    isRead: true,
                    readAt: new Date()
                }
            },
            {
                new: true
            }
        );

        if (!notification) {
            const existingNotification = await Notification.findOne({
                _id: id,
                recipient: req.user._id,
                recipientRole: req.user.role
            });

            if (!existingNotification) {
                return res.status(404).json({
                    success: false,
                    message: "Notification not found."
                });
            }

            return res.status(200).json({
                success: true,
                message: "Notification has already been read.",
                notification: {
                    id: existingNotification._id,
                    isRead: existingNotification.isRead,
                    readAt: existingNotification.readAt
                }
            });
        }

        return res.status(200).json({
            success: true,
            message: "Notification marked as read successfully.",
            notification: {
                id: notification._id,
                isRead: notification.isRead,
                readAt: notification.readAt
            }
        });

    } catch (error) {
        console.error("Mark Notification As Read Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to mark notification as read."
        });
    }
};

// Mark all notifications as read
const markAllNotificationsAsRead = async (req, res) => {
    try {
        const result = await Notification.updateMany(
            {
                recipient: req.user._id,
                recipientRole: req.user.role,
                isRead: false
            },
            {
                $set: {
                    isRead: true,
                    readAt: new Date()
                }
            }
        );

        return res.status(200).json({
            success: true,
            message: "All notifications marked as read successfully.",
            modifiedCount: result.modifiedCount
        });

    } catch (error) {
        console.error("Mark All Notifications As Read Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to mark all notifications as read."
        });
    }
};

module.exports = {
    getMyNotifications,
    getUnreadNotificationCount,
    markNotificationAsRead,
    markAllNotificationsAsRead
};

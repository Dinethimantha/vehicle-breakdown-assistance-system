
const Notification = require("../models/Notification");
const User = require("../models/User");

// Create a notification
const createNotification = async ({
    recipient,
    recipientRole,
    title,
    message,
    type = "general",
    relatedBooking = null,
    relatedCommission = null
}) => {
    try {
        if (!recipient || !recipientRole || !title || !message) {
            throw new Error("Required notification details are missing.");
        }

        const notification = await Notification.create({
            recipient,
            recipientRole,
            title,
            message,
            type,
            relatedBooking,
            relatedCommission
        });

        return notification;

    } catch (error) {
        console.error("Create Notification Error:", error.message);
        return null;
    }
};

// Notify all administrators
const notifyAdmins = async ({
    title,
    message,
    type = "general",
    relatedBooking = null,
    relatedCommission = null
}) => {
    try {
        const admins = await User.find({
            role: "admin",
            accountStatus: "approved"
        }).select("_id");

        if (!admins.length) {
            return [];
        }

        const notifications = await Promise.all(
            admins.map((admin) =>
                createNotification({
                    recipient: admin._id,
                    recipientRole: "admin",
                    title,
                    message,
                    type,
                    relatedBooking,
                    relatedCommission
                })
            )
        );

        return notifications.filter(Boolean);

    } catch (error) {
        console.error("Notify Admins Error:", error.message);
        return [];
    }
};

// Notify a service provider
const notifyProvider = async ({
    providerUserId,
    title,
    message,
    type = "general",
    relatedBooking = null,
    relatedCommission = null
}) => {
    try {
        if (!providerUserId) {
            return null;
        }

        const provider = await User.findOne({
            _id: providerUserId,
            role: "provider"
        }).select("_id");

        if (!provider) {
            return null;
        }

        return await createNotification({
            recipient: provider._id,
            recipientRole: "provider",
            title,
            message,
            type,
            relatedBooking,
            relatedCommission
        });

    } catch (error) {
        console.error("Notify Provider Error:", error.message);
        return null;
    }
};

module.exports = {
    createNotification,
    notifyAdmins,
    notifyProvider
};

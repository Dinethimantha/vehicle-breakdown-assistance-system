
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
    if (!recipient || !recipientRole || !title || !message) {
        console.error("Create Notification Error: Required notification details are missing.");
        return null;
    }

    try {
        const notification = await Notification.create({
            recipient,
            recipientRole,
            title,
            message,
            type,
            relatedBooking,
            relatedCommission
        });

        console.log(
            `Notification created: ${type} for ${recipientRole} ${recipient}`
        );

        return notification;

    } catch (error) {
        console.error("Create Notification Error:", error);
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
            console.log("Notify Admins: No approved administrators found.");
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
        console.error("Notify Admins Error:", error);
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
            console.error("Notify Provider: Provider user ID is missing.");
            return null;
        }

        const provider = await User.findOne({
            _id: providerUserId,
            role: "provider"
        }).select("_id");

        if (!provider) {
            console.error("Notify Provider: Provider account not found.");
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
        console.error("Notify Provider Error:", error);
        return null;
    }
};

// Notify a registered customer
const notifyCustomer = async ({
    customerUserId,
    title,
    message,
    type = "general",
    relatedBooking = null,
    relatedCommission = null
}) => {
    try {
        if (!customerUserId) {
            console.error("Notify Customer: Customer user ID is missing. Guest booking may be used.");
            return null;
        }

        const customer = await User.findOne({
            _id: customerUserId,
            role: "customer",
            accountStatus: "approved"
        }).select("_id");

        if (!customer) {
            console.error(
                "Notify Customer: Approved customer account not found:",
                customerUserId
            );
            return null;
        }

        return await createNotification({
            recipient: customer._id,
            recipientRole: "customer",
            title,
            message,
            type,
            relatedBooking,
            relatedCommission
        });

    } catch (error) {
        console.error("Notify Customer Error:", error);
        return null;
    }
};

module.exports = {
    createNotification,
    notifyAdmins,
    notifyProvider,
    notifyCustomer
};

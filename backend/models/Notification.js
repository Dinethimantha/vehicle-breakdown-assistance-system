
const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema(
    {
        recipient: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true
        },

        recipientRole: {
            type: String,
            enum: ["admin", "provider", "customer"],
            required: true
        },

        title: {
            type: String,
            required: true,
            trim: true,
            maxlength: 150
        },

        message: {
            type: String,
            required: true,
            trim: true,
            maxlength: 1000
        },

        type: {
            type: String,
            enum: [
                "provider_registration",
                "booking_request",
                "booking_accepted",
                "booking_rejected",
                "booking_on_the_way",
                "booking_in_progress",
                "booking_completed",
                "commission_created",
                "general"
            ],
            default: "general",
            required: true
        },

        relatedBooking: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Booking",
            default: null
        },

        relatedCommission: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Commission",
            default: null
        },

        isRead: {
            type: Boolean,
            default: false,
            index: true
        },

        readAt: {
            type: Date,
            default: null
        }
    },
    {
        timestamps: true
    }
);

notificationSchema.index({
    recipient: 1,
    isRead: 1,
    createdAt: -1
});

module.exports = mongoose.model("Notification", notificationSchema);

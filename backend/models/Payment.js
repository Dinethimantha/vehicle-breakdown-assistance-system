const mongoose = require("mongoose");

const paymentSchema = new mongoose.Schema(
    {
        booking: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Booking",
            required: true
        },

        customer: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        orderId: {
            type: String,
            required: true,
            unique: true,
            trim: true
        },

        amount: {
            type: Number,
            required: true,
            min: 0.01
        },

        currency: {
            type: String,
            enum: ["LKR"],
            default: "LKR"
        },

        gateway: {
            type: String,
            enum: ["payhere"],
            default: "payhere"
        },

        status: {
            type: String,
            enum: [
                "pending",
                "paid",
                "failed",
                "cancelled",
                "chargeback"
            ],
            default: "pending"
        },

        paymentId: {
            type: String,
            default: null
        },

        paymentMethod: {
            type: String,
            default: null
        },

        statusCode: {
            type: Number,
            default: null
        },

        statusMessage: {
            type: String,
            default: null
        },

        notifiedAt: {
            type: Date,
            default: null
        },

        paidAt: {
            type: Date,
            default: null
        }
    },
    {
        timestamps: true
    }
);

paymentSchema.index({
    booking: 1,
    createdAt: -1
});

paymentSchema.index({
    customer: 1,
    createdAt: -1
});

module.exports = mongoose.model("Payment", paymentSchema);
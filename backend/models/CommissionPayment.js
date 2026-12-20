
const mongoose = require("mongoose");

const commissionPaymentSchema = new mongoose.Schema(
    {
        provider: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "ServiceProvider",
            required: true,
            index: true
        },

        amount: {
            type: Number,
            required: true,
            min: 0.01
        },

        paymentMethod: {
            type: String,
            enum: ["bank_transfer"],
            default: "bank_transfer",
            required: true
        },

        bankReference: {
            type: String,
            required: true,
            trim: true,
            maxlength: 100
        },

        receipt: {
            type: String,
            required: true,
            trim: true
        },

        paymentStatus: {
            type: String,
            enum: ["pending", "approved", "rejected"],
            default: "pending",
            index: true
        },

        adminNote: {
            type: String,
            trim: true,
            maxlength: 500,
            default: ""
        },

        reviewedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },

        reviewedAt: {
            type: Date,
            default: null
        }
    },
    {
        timestamps: true
    }
);

commissionPaymentSchema.index({ provider: 1, createdAt: -1 });
commissionPaymentSchema.index({ paymentStatus: 1, createdAt: -1 });

module.exports = mongoose.model(
    "CommissionPayment",
    commissionPaymentSchema
);

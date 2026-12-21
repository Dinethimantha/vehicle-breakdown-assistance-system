
const mongoose = require("mongoose");

const commissionSchema = new mongoose.Schema(
    {
        booking: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Booking",
            required: true,
            unique: true
        },

        provider: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "ServiceProvider",
            required: true
        },

        bookingNumber: {
            type: String,
            required: true,
            trim: true
        },

        customerName: {
            type: String,
            required: true,
            trim: true
        },

        finalCost: {
            type: Number,
            required: true,
            min: 0
        },

        commissionRate: {
            type: Number,
            required: true,
            default: 10,
            min: 0,
            max: 100
        },

        commissionAmount: {
            type: Number,
            required: true,
            min: 0
        },

        providerAmount: {
            type: Number,
            required: true,
            min: 0
        },

        paidAmount: {
            type: Number,
            default: 0,
            min: 0
        },

        paymentStatus: {
            type: String,
            enum: ["pending", "paid", "cancelled"],
            default: "pending"
        },

        dueDate: {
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

commissionSchema.index({ provider: 1, createdAt: -1 });
commissionSchema.index({ paymentStatus: 1, createdAt: -1 });
commissionSchema.index({ provider: 1, paymentStatus: 1, dueDate: 1 });

module.exports = mongoose.model("Commission", commissionSchema);

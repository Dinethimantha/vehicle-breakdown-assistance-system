
const mongoose = require("mongoose");

const bookingSchema = new mongoose.Schema(
    {
        bookingNumber: {
            type: String,
            required: true,
            unique: true,
            trim: true
        },

        customerUser: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },

        customer: {
            name: {
                type: String,
                required: true,
                trim: true
            },

            phone: {
                type: String,
                required: true,
                trim: true
            }
        },

        vehicle: {
            type: {
                type: String,
                required: true,
                enum: [
                    "car",
                    "van",
                    "bike",
                    "three_wheeler",
                    "lorry",
                    "bus",
                    "other"
                ]
            },

            registrationNumber: {
                type: String,
                required: true,
                trim: true,
                uppercase: true
            }
        },

        breakdown: {
            issue: {
                type: String,
                required: true,
                enum: [
                    "engine_problem",
                    "battery_problem",
                    "flat_tyre",
                    "fuel_empty",
                    "accident",
                    "overheating",
                    "electrical_problem",
                    "brake_problem",
                    "other"
                ]
            },

            description: {
                type: String,
                trim: true,
                maxlength: 1000,
                default: ""
            }
        },

        location: {
            type: {
                type: String,
                enum: ["Point"],
                default: "Point"
            },

            coordinates: {
                type: [Number],
                required: true,
                validate: {
                    validator: function (coordinates) {
                        return (
                            coordinates.length === 2 &&
                            coordinates[0] >= -180 &&
                            coordinates[0] <= 180 &&
                            coordinates[1] >= -90 &&
                            coordinates[1] <= 90
                        );
                    },
                    message: "Invalid location coordinates."
                }
            },

            address: {
                type: String,
                trim: true,
                default: ""
            }
        },

        assignedProvider: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "ServiceProvider",
            default: null
        },

        providerResponse: {
            type: String,
            enum: [
                "not_sent",
                "pending",
                "accepted",
                "rejected"
            ],
            default: "not_sent"
        },

        status: {
            type: String,
            enum: [
                "pending",
                "accepted",
                "on_the_way",
                "in_progress",
                "completed",
                "cancelled",
                "rejected"
            ],
            default: "pending"
        },

        estimatedDistance: {
            type: Number,
            default: null,
            min: 0
        },

        estimatedCost: {
            type: Number,
            default: null,
            min: 0
        },

        repairCost: {
            type: Number,
            default: null,
            min: 0
        },

        finalCost: {
            type: Number,
            default: null,
            min: 0
        },

        paymentStatus: {
            type: String,
            enum: [
                "pending",
                "paid",
                "failed",
                "refunded"
            ],
            default: "pending"
        },

        paymentMethod: {
            type: String,
            enum: [
                "payhere",
                "cash",
                "bank_transfer",
                null
            ],
            default: null
        },

        paymentReference: {
            type: String,
            trim: true,
            default: ""
        },

        paymentConfirmedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },

        paymentConfirmedAt: {
            type: Date,
            default: null
        },

        paidAt: {
            type: Date,
            default: null
        },

        completedAt: {
            type: Date,
            default: null
        }
    },
    {
        timestamps: true
    }
);

bookingSchema.index({ location: "2dsphere" });

bookingSchema.index({
    customerUser: 1,
    createdAt: -1
});

bookingSchema.index({
    assignedProvider: 1,
    status: 1
});

bookingSchema.index({
    status: 1,
    createdAt: -1
});

bookingSchema.index({
    assignedProvider: 1,
    providerResponse: 1
});

module.exports = mongoose.model("Booking", bookingSchema);

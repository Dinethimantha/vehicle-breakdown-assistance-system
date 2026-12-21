
const mongoose = require("mongoose");

const serviceProviderSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            unique: true
        },

        businessName: {
            type: String,
            required: true,
            trim: true
        },

        description: {
            type: String,
            required: true,
            trim: true
        },

        vehicleTypes: {
            type: [{
                type: String,
                enum: [
                    "car",
                    "van",
                    "bike",
                    "three_wheeler",
                    "lorry",
                    "bus",
                    "other"
                ]
            }],
            required: true
        },

        services: {
            type: [{
                type: String,
                enum: [
                    "towing",
                    "battery_jump_start",
                    "tyre_repair",
                    "fuel_delivery",
                    "engine_repair",
                    "mechanical_repair",
                    "electrical_repair",
                    "lockout_assistance",
                    "other"
                ]
            }],
            required: true
        },

        address: {
            type: String,
            required: true,
            trim: true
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
            }
        },

        serviceRadius: {
            type: Number,
            required: true,
            min: 1,
            max: 200
        },

        contactNumber: {
            type: String,
            required: true,
            trim: true
        },

        isAvailable: {
            type: Boolean,
            default: false
        },

        operatingHours: {
            start: {
                type: String,
                default: "08:00"
            },
            end: {
                type: String,
                default: "18:00"
            }
        },

        averageRating: {
            type: Number,
            default: 0,
            min: 0,
            max: 5
        },

        totalReviews: {
            type: Number,
            default: 0,
            min: 0
        },

        profileCompleted: {
            type: Boolean,
            default: false
        },

        isLocked: {
            type: Boolean,
            default: false
        },

        lockType: {
            type: String,
            enum: ["none", "automatic", "manual"],
            default: "none"
        },

        lockReason: {
            type: String,
            default: null,
            trim: true
        },

        lockedAt: {
            type: Date,
            default: null
        },

        lockedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        }
    },
    {
        timestamps: true
    }
);

serviceProviderSchema.index({ location: "2dsphere" });
serviceProviderSchema.index({ isLocked: 1, lockType: 1 });

module.exports = mongoose.model("ServiceProvider", serviceProviderSchema);

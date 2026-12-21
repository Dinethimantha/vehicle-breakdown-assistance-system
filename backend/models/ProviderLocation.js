
const mongoose = require("mongoose");

const providerLocationSchema = new mongoose.Schema(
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
                    message: "Invalid provider location coordinates."
                }
            }
        },

        accuracy: {
            type: Number,
            min: 0,
            default: null
        },

        heading: {
            type: Number,
            min: 0,
            max: 360,
            default: null
        },

        speed: {
            type: Number,
            min: 0,
            default: null
        },

        trackingStatus: {
            type: String,
            enum: [
                "inactive",
                "sharing",
                "arrived",
                "stopped"
            ],
            default: "inactive"
        },

        sharingStartedAt: {
            type: Date,
            default: null
        },

        sharingStoppedAt: {
            type: Date,
            default: null
        },

        arrivedAt: {
            type: Date,
            default: null
        },

        lastUpdated: {
            type: Date,
            default: Date.now
        }
    },
    {
        timestamps: true
    }
);

providerLocationSchema.index({
    location: "2dsphere"
});

providerLocationSchema.index({
    provider: 1,
    trackingStatus: 1
});

module.exports = mongoose.model(
    "ProviderLocation",
    providerLocationSchema
);


const mongoose = require("mongoose");

const adminSettingsSchema = new mongoose.Schema(
    {
        key: {
            type: String,
            default: "global",
            unique: true,
            required: true
        },

        commissionAutoLockEnabled: {
            type: Boolean,
            default: true
        },

        commissionGracePeriodDays: {
            type: Number,
            default: 7,
            min: 1,
            max: 365
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model("AdminSettings", adminSettingsSchema);

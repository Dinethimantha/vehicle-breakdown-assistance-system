
const mongoose = require("mongoose");

const providerVerificationSchema = new mongoose.Schema(
    {
        nicNumber: {
            type: String,
            trim: true,
            uppercase: true,
            default: undefined
        },

        drivingLicenceNumber: {
            type: String,
            trim: true,
            uppercase: true,
            default: undefined
        },

        businessRegistrationNumber: {
            type: String,
            trim: true,
            uppercase: true,
            default: undefined
        },

        documents: {
            nicDocument: {
                type: String,
                default: null
            },

            drivingLicenceDocument: {
                type: String,
                default: null
            },

            businessRegistrationDocument: {
                type: String,
                default: null
            }
        },

        status: {
            type: String,
            enum: [
                "not_submitted",
                "pending",
                "verified",
                "rejected"
            ],
            default: "not_submitted"
        },

        rejectionReason: {
            type: String,
            default: ""
        },

        reviewedAt: {
            type: Date,
            default: null
        },

        reviewedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        }
    },
    {
        _id: false
    }
);

const userSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true
        },

        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true
        },

        phone: {
            type: String,
            required: true,
            trim: true
        },

        password: {
            type: String,
            required: true
        },

        role: {
            type: String,
            enum: ["admin", "provider", "customer"],
            default: "provider"
        },

        accountStatus: {
            type: String,
            enum: ["pending", "approved", "rejected", "suspended"],
            default: "pending"
        },

        verificationStatus: {
            type: String,
            enum: [
                "not_submitted",
                "pending",
                "verified",
                "rejected"
            ],
            default: "not_submitted"
        },

        providerVerification: {
            type: providerVerificationSchema,
            default: () => ({})
        },

        isVerified: {
            type: Boolean,
            default: false
        }
    },
    {
        timestamps: true
    }
);

userSchema.index(
    { "providerVerification.nicNumber": 1 },
    {
        unique: true,
        partialFilterExpression: {
            role: "provider",
            "providerVerification.nicNumber": { $type: "string" }
        }
    }
);

userSchema.index(
    { "providerVerification.drivingLicenceNumber": 1 },
    {
        unique: true,
        partialFilterExpression: {
            role: "provider",
            "providerVerification.drivingLicenceNumber": { $type: "string" }
        }
    }
);

userSchema.index(
    { "providerVerification.businessRegistrationNumber": 1 },
    {
        unique: true,
        partialFilterExpression: {
            role: "provider",
            "providerVerification.businessRegistrationNumber": { $type: "string" }
        }
    }
);

module.exports = mongoose.model("User", userSchema);

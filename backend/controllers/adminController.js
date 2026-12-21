
const mongoose = require("mongoose");
const fs = require("fs");
const path = require("path");

const User = require("../models/User");
const ServiceProvider = require("../models/ServiceProvider");
const Booking = require("../models/Booking");
const AdminSettings = require("../models/AdminSettings");
const Commission = require("../models/Commission");

const {
    uploadDirectory
} = require("../middleware/providerVerificationUpload");

const {
    checkAndUpdateProviderLocks
} = require("../utils/commissionAutoLock");

const getPendingProviders = async (req, res) => {
    try {
        const providers = await User.find({
            role: "provider",
            accountStatus: "pending"
        })
            .select("-password")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: providers.length,
            providers
        });
    } catch (error) {
        console.error("Get Pending Providers Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve pending providers."
        });
    }
};

const getAllProviders = async (req, res) => {
    try {
        const providers = await User.find({
            role: "provider",
            accountStatus: { $in: ["approved", "suspended"] }
        })
            .select("-password")
            .sort({ createdAt: -1 })
            .lean();

        const providerIds = providers.map(provider => provider._id);

        const profiles = await ServiceProvider.find({
            user: { $in: providerIds }
        }).lean();

        const profileMap = new Map(
            profiles.map(profile => [profile.user.toString(), profile])
        );

        const result = providers.map(provider => ({
            ...provider,
            providerProfile: profileMap.get(provider._id.toString()) || null
        }));

        return res.status(200).json({
            success: true,
            count: result.length,
            providers: result
        });
    } catch (error) {
        console.error("Get All Providers Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve providers."
        });
    }
};

const getAllCustomers = async (req, res) => {
    try {
        const customers = await User.find({
            role: "customer"
        })
            .select("-password -providerVerification")
            .sort({ createdAt: -1 })
            .lean();

        const customerIds = customers.map(customer => customer._id);

        const bookingCounts = await Booking.aggregate([
            {
                $match: {
                    customerUser: { $in: customerIds }
                }
            },
            {
                $group: {
                    _id: "$customerUser",
                    totalBookings: { $sum: 1 },
                    completedBookings: {
                        $sum: {
                            $cond: [
                                { $eq: ["$status", "completed"] },
                                1,
                                0
                            ]
                        }
                    }
                }
            }
        ]);

        const bookingCountMap = new Map(
            bookingCounts.map(item => [
                item._id.toString(),
                {
                    totalBookings: item.totalBookings,
                    completedBookings: item.completedBookings
                }
            ])
        );

        const result = customers.map(customer => {
            const bookingInfo = bookingCountMap.get(
                customer._id.toString()
            ) || {
                totalBookings: 0,
                completedBookings: 0
            };

            return {
                ...customer,
                totalBookings: bookingInfo.totalBookings,
                completedBookings: bookingInfo.completedBookings
            };
        });

        const activeCustomers = customers.filter(
            customer => customer.accountStatus === "approved"
        ).length;

        return res.status(200).json({
            success: true,
            count: result.length,
            summary: {
                totalCustomers: result.length,
                activeCustomers,
                inactiveCustomers: result.length - activeCustomers
            },
            customers: result
        });
    } catch (error) {
        console.error("Get All Customers Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve customers."
        });
    }
};

const getAllBookings = async (req, res) => {
    try {
        const bookings = await Booking.find()
            .populate({
                path: "assignedProvider",
                select: "businessName contactNumber address averageRating totalReviews"
            })
            .sort({ createdAt: -1 })
            .lean();

        return res.status(200).json({
            success: true,
            count: bookings.length,
            bookings
        });
    } catch (error) {
        console.error("Get All Bookings Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve bookings."
        });
    }
};

// Securely view a provider verification document
const getProviderVerificationDocument = async (req, res) => {
    try {
        const { id, documentType } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid provider ID."
            });
        }

        const allowedDocuments = [
            "nicDocument",
            "drivingLicenceDocument",
            "businessRegistrationDocument"
        ];

        if (!allowedDocuments.includes(documentType)) {
            return res.status(400).json({
                success: false,
                message: "Invalid document type."
            });
        }

        const provider = await User.findOne({
            _id: id,
            role: "provider"
        }).select("providerVerification.documents");

        if (!provider) {
            return res.status(404).json({
                success: false,
                message: "Provider not found."
            });
        }

        const filename =
            provider.providerVerification?.documents?.[documentType];

        if (!filename) {
            return res.status(404).json({
                success: false,
                message: "Document not found."
            });
        }

        if (path.basename(filename) !== filename) {
            return res.status(400).json({
                success: false,
                message: "Invalid document reference."
            });
        }

        const filePath = path.resolve(uploadDirectory, filename);
        const safeDirectory = path.resolve(uploadDirectory) + path.sep;

        if (!filePath.startsWith(safeDirectory)) {
            return res.status(400).json({
                success: false,
                message: "Invalid document path."
            });
        }

        if (!fs.existsSync(filePath)) {
            return res.status(404).json({
                success: false,
                message: "Document file is unavailable."
            });
        }

        const extension = path.extname(filename).toLowerCase();

        const contentTypes = {
            ".jpg": "image/jpeg",
            ".jpeg": "image/jpeg",
            ".png": "image/png",
            ".pdf": "application/pdf"
        };

        const contentType = contentTypes[extension];

        if (!contentType) {
            return res.status(400).json({
                success: false,
                message: "Unsupported document format."
            });
        }

        res.setHeader("Content-Type", contentType);
        res.setHeader("Content-Disposition", "inline");
        res.setHeader("X-Content-Type-Options", "nosniff");
        res.setHeader("Cache-Control", "private, no-store");

        return res.sendFile(filePath);
    } catch (error) {
        console.error("Get Verification Document Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve verification document."
        });
    }
};

// Verify provider identity documents
const verifyProviderDocuments = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid provider ID."
            });
        }

        const provider = await User.findOne({
            _id: id,
            role: "provider"
        });

        if (!provider) {
            return res.status(404).json({
                success: false,
                message: "Provider not found."
            });
        }

        if (provider.verificationStatus === "verified") {
            return res.status(400).json({
                success: false,
                message: "Provider documents are already verified."
            });
        }

        const documents = provider.providerVerification?.documents;

        if (
            !documents?.nicDocument ||
            !documents?.drivingLicenceDocument
        ) {
            return res.status(400).json({
                success: false,
                message: "Required verification documents are missing."
            });
        }

        const requiredFiles = [
            documents.nicDocument,
            documents.drivingLicenceDocument
        ];

        for (const filename of requiredFiles) {
            const filePath = path.resolve(uploadDirectory, filename);

            if (!fs.existsSync(filePath)) {
                return res.status(400).json({
                    success: false,
                    message: "One or more required documents are unavailable."
                });
            }
        }

        provider.verificationStatus = "verified";
        provider.isVerified = true;

        provider.providerVerification.status = "verified";
        provider.providerVerification.rejectionReason = "";
        provider.providerVerification.reviewedAt = new Date();
        provider.providerVerification.reviewedBy = req.user._id;

        await provider.save();

        return res.status(200).json({
            success: true,
            message: "Provider documents verified successfully.",
            provider
        });
    } catch (error) {
        console.error("Verify Provider Documents Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to verify provider documents."
        });
    }
};

// Reject provider identity verification
const rejectProviderVerification = async (req, res) => {
    try {
        const { id } = req.params;
        const { reason } = req.body;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid provider ID."
            });
        }

        if (!reason || !reason.trim()) {
            return res.status(400).json({
                success: false,
                message: "Please provide a verification rejection reason."
            });
        }

        const provider = await User.findOne({
            _id: id,
            role: "provider"
        });

        if (!provider) {
            return res.status(404).json({
                success: false,
                message: "Provider not found."
            });
        }

        provider.verificationStatus = "rejected";
        provider.isVerified = false;

        provider.providerVerification.status = "rejected";
        provider.providerVerification.rejectionReason = reason.trim();
        provider.providerVerification.reviewedAt = new Date();
        provider.providerVerification.reviewedBy = req.user._id;

        await provider.save();

        return res.status(200).json({
            success: true,
            message: "Provider verification rejected successfully.",
            provider
        });
    } catch (error) {
        console.error("Reject Provider Verification Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to reject provider verification."
        });
    }
};

// Approve provider account only after document verification
const approveProvider = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid provider ID."
            });
        }

        const provider = await User.findOneAndUpdate(
            {
                _id: id,
                role: "provider",
                accountStatus: "pending",
                verificationStatus: "verified"
            },
            {
                $set: {
                    accountStatus: "approved",
                    isVerified: true
                }
            },
            {
                new: true,
                runValidators: true
            }
        ).select("-password");

        if (!provider) {
            return res.status(400).json({
                success: false,
                message: "Provider must complete document verification before account approval."
            });
        }

        return res.status(200).json({
            success: true,
            message: "Provider approved successfully.",
            provider
        });
    } catch (error) {
        console.error("Approve Provider Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to approve provider."
        });
    }
};

const rejectProvider = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid provider ID."
            });
        }

        const provider = await User.findOneAndUpdate(
            {
                _id: id,
                role: "provider",
                accountStatus: "pending"
            },
            {
                $set: {
                    accountStatus: "rejected",
                    isVerified: false
                }
            },
            {
                new: true,
                runValidators: true
            }
        ).select("-password");

        if (!provider) {
            return res.status(404).json({
                success: false,
                message: "Pending provider not found."
            });
        }

        return res.status(200).json({
            success: true,
            message: "Provider registration rejected successfully.",
            provider
        });
    } catch (error) {
        console.error("Reject Provider Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to reject provider."
        });
    }
};

const activateProvider = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid provider ID."
            });
        }

        const provider = await User.findOneAndUpdate(
            {
                _id: id,
                role: "provider",
                accountStatus: "suspended",
                verificationStatus: "verified"
            },
            {
                $set: {
                    accountStatus: "approved",
                    isVerified: true
                }
            },
            {
                new: true,
                runValidators: true
            }
        ).select("-password");

        if (!provider) {
            return res.status(400).json({
                success: false,
                message: "Only verified providers can be activated."
            });
        }

        return res.status(200).json({
            success: true,
            message: "Provider activated successfully.",
            provider
        });
    } catch (error) {
        console.error("Activate Provider Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to activate provider."
        });
    }
};

const deactivateProvider = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid provider ID."
            });
        }

        const provider = await User.findOneAndUpdate(
            {
                _id: id,
                role: "provider",
                accountStatus: "approved"
            },
            {
                $set: {
                    accountStatus: "suspended"
                }
            },
            {
                new: true,
                runValidators: true
            }
        ).select("-password");

        if (!provider) {
            return res.status(404).json({
                success: false,
                message: "Active provider not found."
            });
        }

        await ServiceProvider.updateOne(
            { user: provider._id },
            { $set: { isAvailable: false } }
        );

        return res.status(200).json({
            success: true,
            message: "Provider deactivated successfully.",
            provider
        });
    } catch (error) {
        console.error("Deactivate Provider Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to deactivate provider."
        });
    }
};

// Confirm customer payment for a completed booking
const confirmBookingPayment = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid booking ID."
            });
        }

        const booking = await Booking.findOneAndUpdate(
            {
                _id: id,
                status: "completed",
                paymentStatus: "pending",
                finalCost: { $gt: 0 }
            },
            {
                $set: {
                    paymentStatus: "paid",
                    paidAt: new Date()
                }
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!booking) {
            return res.status(400).json({
                success: false,
                message: "Booking is not eligible for payment confirmation. Check booking status and payment status."
            });
        }

        return res.status(200).json({
            success: true,
            message: "Payment confirmed successfully.",
            booking: {
                id: booking._id,
                bookingNumber: booking.bookingNumber,
                finalCost: booking.finalCost,
                paymentStatus: booking.paymentStatus,
                paidAt: booking.paidAt
            }
        });
    } catch (error) {
        console.error("Confirm Booking Payment Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to confirm booking payment."
        });
    }
};

// Get commission auto-lock settings
const getCommissionAutoLockSettings = async (req, res) => {
    try {
        let settings = await AdminSettings.findOne({
            key: "global"
        });

        if (!settings) {
            settings = await AdminSettings.create({
                key: "global",
                commissionAutoLockEnabled: true,
                commissionGracePeriodDays: 7
            });
        }

        return res.status(200).json({
            success: true,
            settings: {
                commissionAutoLockEnabled: settings.commissionAutoLockEnabled,
                commissionGracePeriodDays: settings.commissionGracePeriodDays
            }
        });
    } catch (error) {
        console.error("Get Commission Settings Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve commission settings."
        });
    }
};

// Update commission auto-lock settings
const updateCommissionAutoLockSettings = async (req, res) => {
    try {
        const {
            commissionAutoLockEnabled,
            commissionGracePeriodDays
        } = req.body;

        if (
            commissionAutoLockEnabled !== undefined &&
            typeof commissionAutoLockEnabled !== "boolean"
        ) {
            return res.status(400).json({
                success: false,
                message: "Auto-lock enabled must be true or false."
            });
        }

        if (
            commissionGracePeriodDays !== undefined &&
            (
                !Number.isInteger(Number(commissionGracePeriodDays)) ||
                Number(commissionGracePeriodDays) < 1 ||
                Number(commissionGracePeriodDays) > 365
            )
        ) {
            return res.status(400).json({
                success: false,
                message: "Grace period must be between 1 and 365 days."
            });
        }

        if (
            commissionAutoLockEnabled === undefined &&
            commissionGracePeriodDays === undefined
        ) {
            return res.status(400).json({
                success: false,
                message: "No settings were provided for updating."
            });
        }

        const settings = await AdminSettings.findOneAndUpdate(
            { key: "global" },
            {
                $set: {
                    ...(commissionAutoLockEnabled !== undefined && {
                        commissionAutoLockEnabled
                    }),
                    ...(commissionGracePeriodDays !== undefined && {
                        commissionGracePeriodDays: Number(commissionGracePeriodDays)
                    })
                }
            },
            {
                new: true,
                upsert: true,
                runValidators: true,
                setDefaultsOnInsert: true
            }
        );

        // Recalculate due dates for existing unpaid commissions
        if (commissionGracePeriodDays !== undefined) {
            const pendingCommissions = await Commission.find({
                paymentStatus: "pending"
            });

            const now = new Date();

            for (const commission of pendingCommissions) {
                const baseDate = commission.createdAt || now;
                const dueDate = new Date(baseDate);

                dueDate.setDate(
                    dueDate.getDate() + Number(commissionGracePeriodDays)
                );

                commission.dueDate = dueDate;
                await commission.save();
            }
        }

        await checkAndUpdateProviderLocks();

        return res.status(200).json({
            success: true,
            message: "Commission settings updated successfully.",
            settings: {
                commissionAutoLockEnabled: settings.commissionAutoLockEnabled,
                commissionGracePeriodDays: settings.commissionGracePeriodDays
            }
        });
    } catch (error) {
        console.error("Update Commission Settings Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to update commission settings."
        });
    }
};

// Manually lock a provider account
const lockProviderAccount = async (req, res) => {
    try {
        const { id } = req.params;
        const { reason } = req.body;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid provider ID."
            });
        }

        if (!reason || typeof reason !== "string" || !reason.trim()) {
            return res.status(400).json({
                success: false,
                message: "Please provide a reason for locking this provider."
            });
        }

        const provider = await ServiceProvider.findById(id);

        if (!provider) {
            return res.status(404).json({
                success: false,
                message: "Provider profile not found."
            });
        }

        provider.isLocked = true;
        provider.lockType = "manual";
        provider.lockReason = reason.trim();
        provider.lockedAt = new Date();
        provider.lockedBy = req.user._id;

        await provider.save();

        return res.status(200).json({
            success: true,
            message: "Provider account locked successfully.",
            provider: {
                id: provider._id,
                isLocked: provider.isLocked,
                lockType: provider.lockType,
                lockReason: provider.lockReason,
                lockedAt: provider.lockedAt
            }
        });
    } catch (error) {
        console.error("Lock Provider Account Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to lock provider account."
        });
    }
};

// Manually unlock a provider account
const unlockProviderAccount = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid provider ID."
            });
        }

        const provider = await ServiceProvider.findById(id);

        if (!provider) {
            return res.status(404).json({
                success: false,
                message: "Provider profile not found."
            });
        }

        provider.isLocked = false;
        provider.lockType = "none";
        provider.lockReason = null;
        provider.lockedAt = null;
        provider.lockedBy = null;

        await provider.save();

        return res.status(200).json({
            success: true,
            message: "Provider account unlocked successfully.",
            provider: {
                id: provider._id,
                isLocked: provider.isLocked,
                lockType: provider.lockType,
                lockReason: provider.lockReason
            }
        });
    } catch (error) {
        console.error("Unlock Provider Account Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to unlock provider account."
        });
    }
};

module.exports = {
    getPendingProviders,
    getAllProviders,
    getAllCustomers,
    getAllBookings,
    getProviderVerificationDocument,
    verifyProviderDocuments,
    rejectProviderVerification,
    approveProvider,
    rejectProvider,
    activateProvider,
    deactivateProvider,
    confirmBookingPayment,
    getCommissionAutoLockSettings,
    updateCommissionAutoLockSettings,
    lockProviderAccount,
    unlockProviderAccount
};

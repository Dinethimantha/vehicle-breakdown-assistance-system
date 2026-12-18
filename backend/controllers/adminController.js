
const mongoose = require("mongoose");
const User = require("../models/User");
const ServiceProvider = require("../models/ServiceProvider");
const Booking = require("../models/Booking");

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
                accountStatus: "pending"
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
            return res.status(404).json({
                success: false,
                message: "Pending provider not found."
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
                accountStatus: "suspended"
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
            return res.status(404).json({
                success: false,
                message: "Inactive provider not found."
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

module.exports = {
    getPendingProviders,
    getAllProviders,
    getAllBookings,
    approveProvider,
    rejectProvider,
    activateProvider,
    deactivateProvider
};

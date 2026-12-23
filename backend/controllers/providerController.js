
const mongoose = require("mongoose");
const ServiceProvider = require("../models/ServiceProvider");

const createOrUpdateProviderProfile = async (req, res) => {
    try {
        const {
            businessName,
            description,
            vehicleTypes,
            services,
            address,
            latitude,
            longitude,
            serviceRadius,
            contactNumber,
            operatingHours
        } = req.body;

        if (
            !businessName ||
            !description ||
            !address ||
            !contactNumber ||
            !Array.isArray(vehicleTypes) ||
            vehicleTypes.length === 0 ||
            !Array.isArray(services) ||
            services.length === 0
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide all required business details."
            });
        }

        if (
            latitude === undefined ||
            longitude === undefined ||
            !Number.isFinite(Number(latitude)) ||
            !Number.isFinite(Number(longitude))
        ) {
            return res.status(400).json({
                success: false,
                message: "Valid latitude and longitude are required."
            });
        }

        const lat = Number(latitude);
        const lng = Number(longitude);

        if (
            lat < -90 || lat > 90 ||
            lng < -180 || lng > 180
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid latitude or longitude values."
            });
        }

        const radius = Number(serviceRadius);

        if (
            !Number.isFinite(radius) ||
            radius < 1 ||
            radius > 200
        ) {
            return res.status(400).json({
                success: false,
                message: "Service radius must be between 1 and 200 km."
            });
        }

        const providerData = {
            user: req.user._id,
            businessName: businessName.trim(),
            description: description.trim(),
            vehicleTypes,
            services,
            address: address.trim(),
            location: {
                type: "Point",
                coordinates: [lng, lat]
            },
            serviceRadius: radius,
            contactNumber: contactNumber.trim(),
            operatingHours: operatingHours || {
                start: "08:00",
                end: "18:00"
            },
            profileCompleted: true
        };

        let provider = await ServiceProvider.findOne({
            user: req.user._id
        });

        if (provider) {
            provider = await ServiceProvider.findOneAndUpdate(
                { user: req.user._id },
                { $set: providerData },
                {
                    new: true,
                    runValidators: true
                }
            );
        } else {
            provider = await ServiceProvider.create(providerData);
        }

        return res.status(200).json({
            success: true,
            message: "Provider profile saved successfully.",
            provider
        });

    } catch (error) {
        console.error("Save Provider Profile Error:", error);

        if (error instanceof mongoose.Error.ValidationError) {
            return res.status(400).json({
                success: false,
                message: error.message
            });
        }

        return res.status(500).json({
            success: false,
            message: "Unable to save provider profile."
        });
    }
};

const getMyProviderProfile = async (req, res) => {
    try {
        const provider = await ServiceProvider.findOne({
            user: req.user._id
        }).populate("user", "name email phone");

        if (!provider) {
            return res.status(404).json({
                success: false,
                message: "Provider profile not found. Please complete your business profile."
            });
        }

        return res.status(200).json({
            success: true,
            message: "Provider profile retrieved successfully.",
            provider
        });

    } catch (error) {
        console.error("Get Provider Profile Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve provider profile."
        });
    }
};

const updateAvailability = async (req, res) => {
    try {
        const { isAvailable } = req.body;

        if (typeof isAvailable !== "boolean") {
            return res.status(400).json({
                success: false,
                message: "isAvailable must be true or false."
            });
        }

        // Only verified and admin-approved providers can become available.
        if (
            isAvailable === true &&
            (
                req.user.accountStatus !== "approved" ||
                req.user.verificationStatus !== "verified" ||
                req.user.isVerified !== true
            )
        ) {
            return res.status(403).json({
                success: false,
                message: "Your account and identity documents must be verified and approved before you can become available."
            });
        }

        const provider = await ServiceProvider.findOneAndUpdate(
            {
                user: req.user._id
            },
            {
                $set: {
                    isAvailable
                }
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!provider) {
            return res.status(404).json({
                success: false,
                message: "Provider profile not found."
            });
        }

        return res.status(200).json({
            success: true,
            message: `Availability updated successfully. You are now ${
                isAvailable ? "Available" : "Unavailable"
            }.`,
            isAvailable: provider.isAvailable
        });

    } catch (error) {
        console.error("Update Availability Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to update availability."
        });
    }
};

// Get approved and verified service providers for public Home Page
const getPublicProviders = async (req, res) => {
    try {
        const providers = await ServiceProvider.find({
            profileCompleted: true
        })
            .populate({
                path: "user",
                select: "name accountStatus verificationStatus isVerified",
                match: {
                    accountStatus: "approved",
                    verificationStatus: "verified",
                    isVerified: true
                }
            })
            .select(
                "businessName description vehicleTypes services address isAvailable averageRating totalReviews"
            )
            .sort({ createdAt: -1 })
            .lean();

        const verifiedProviders = providers.filter(
            (provider) => provider.user
        );

        return res.status(200).json({
            success: true,
            count: verifiedProviders.length,
            providers: verifiedProviders
        });

    } catch (error) {
        console.error("Get Public Providers Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to retrieve service providers."
        });
    }
};

module.exports = {
    createOrUpdateProviderProfile,
    getMyProviderProfile,
    updateAvailability,
    getPublicProviders
};

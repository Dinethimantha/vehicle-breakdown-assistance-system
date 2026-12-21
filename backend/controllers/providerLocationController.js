
const mongoose = require("mongoose");

const Booking = require("../models/Booking");
const ServiceProvider = require("../models/ServiceProvider");
const ProviderLocation = require("../models/ProviderLocation");

const getTrackingBooking = async (bookingId, providerId) => {
    if (!mongoose.Types.ObjectId.isValid(bookingId)) {
        return null;
    }

    return Booking.findOne({
        _id: bookingId,
        assignedProvider: providerId,
        customerUser: { $ne: null },
        providerResponse: "accepted",
        status: { $in: ["accepted", "on_the_way"] }
    });
};

const validateCoordinates = (latitude, longitude) => {
    return (
        typeof latitude === "number" &&
        typeof longitude === "number" &&
        Number.isFinite(latitude) &&
        Number.isFinite(longitude) &&
        latitude >= -90 &&
        latitude <= 90 &&
        longitude >= -180 &&
        longitude <= 180
    );
};

const emitTrackingEvent = (req, bookingId, event, data) => {
    const io = req.app.get("io");

    if (io) {
        io.to(`booking:${bookingId}`).emit(event, data);
    }
};

// Start Provider GPS Tracking
const startProviderTracking = async (req, res) => {
    try {
        const { bookingId, latitude, longitude, accuracy, heading, speed } = req.body;

        if (!validateCoordinates(latitude, longitude)) {
            return res.status(400).json({
                success: false,
                message: "Valid GPS coordinates are required."
            });
        }

        const provider = await ServiceProvider.findOne({
            user: req.user._id,
            profileCompleted: true
        });

        if (!provider) {
            return res.status(404).json({
                success: false,
                message: "Provider profile not found."
            });
        }

        const booking = await getTrackingBooking(bookingId, provider._id);

        if (!booking) {
            return res.status(404).json({
                success: false,
                message: "Active registered customer booking not found."
            });
        }

        let providerLocation = await ProviderLocation.findOne({
            booking: booking._id,
            provider: provider._id
        });

        const now = new Date();

        if (providerLocation) {
            providerLocation.location.coordinates = [longitude, latitude];
            providerLocation.accuracy = accuracy ?? null;
            providerLocation.heading = heading ?? null;
            providerLocation.speed = speed ?? null;
            providerLocation.trackingStatus = "sharing";
            providerLocation.sharingStartedAt =
                providerLocation.sharingStartedAt || now;
            providerLocation.sharingStoppedAt = null;
            providerLocation.arrivedAt = null;
            providerLocation.lastUpdated = now;

            await providerLocation.save();
        } else {
            providerLocation = await ProviderLocation.create({
                booking: booking._id,
                provider: provider._id,
                location: {
                    type: "Point",
                    coordinates: [longitude, latitude]
                },
                accuracy: accuracy ?? null,
                heading: heading ?? null,
                speed: speed ?? null,
                trackingStatus: "sharing",
                sharingStartedAt: now,
                lastUpdated: now
            });
        }

        const locationData = {
            bookingId: booking._id,
            latitude,
            longitude,
            accuracy: providerLocation.accuracy,
            heading: providerLocation.heading,
            speed: providerLocation.speed,
            trackingStatus: providerLocation.trackingStatus,
            lastUpdated: providerLocation.lastUpdated
        };

        emitTrackingEvent(
            req,
            booking._id,
            "provider-location-updated",
            locationData
        );

        return res.status(200).json({
            success: true,
            message: "Live location sharing started successfully.",
            location: locationData
        });

    } catch (error) {
        console.error("Start Provider Tracking Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to start location sharing."
        });
    }
};

// Update Provider GPS Location
const updateProviderLocation = async (req, res) => {
    try {
        const {
            bookingId,
            latitude,
            longitude,
            accuracy,
            heading,
            speed
        } = req.body;

        if (!validateCoordinates(latitude, longitude)) {
            return res.status(400).json({
                success: false,
                message: "Valid GPS coordinates are required."
            });
        }

        const provider = await ServiceProvider.findOne({
            user: req.user._id,
            profileCompleted: true
        });

        if (!provider) {
            return res.status(404).json({
                success: false,
                message: "Provider profile not found."
            });
        }

        const booking = await getTrackingBooking(bookingId, provider._id);

        if (!booking) {
            return res.status(404).json({
                success: false,
                message: "Active registered customer booking not found."
            });
        }

        const providerLocation = await ProviderLocation.findOne({
            booking: booking._id,
            provider: provider._id,
            trackingStatus: "sharing"
        });

        if (!providerLocation) {
            return res.status(400).json({
                success: false,
                message: "GPS tracking has not been started."
            });
        }

        providerLocation.location.coordinates = [longitude, latitude];
        providerLocation.accuracy = accuracy ?? null;
        providerLocation.heading = heading ?? null;
        providerLocation.speed = speed ?? null;
        providerLocation.lastUpdated = new Date();

        await providerLocation.save();

        const locationData = {
            bookingId: booking._id,
            latitude,
            longitude,
            accuracy: providerLocation.accuracy,
            heading: providerLocation.heading,
            speed: providerLocation.speed,
            trackingStatus: providerLocation.trackingStatus,
            lastUpdated: providerLocation.lastUpdated
        };

        emitTrackingEvent(
            req,
            booking._id,
            "provider-location-updated",
            locationData
        );

        return res.status(200).json({
            success: true,
            message: "Provider location updated successfully.",
            location: locationData
        });

    } catch (error) {
        console.error("Update Provider Location Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to update provider location."
        });
    }
};

// Stop Provider GPS Tracking
const stopProviderTracking = async (req, res) => {
    try {
        const { bookingId } = req.body;

        const provider = await ServiceProvider.findOne({
            user: req.user._id,
            profileCompleted: true
        });

        if (!provider) {
            return res.status(404).json({
                success: false,
                message: "Provider profile not found."
            });
        }

        const booking = await getTrackingBooking(bookingId, provider._id);

        if (!booking) {
            return res.status(404).json({
                success: false,
                message: "Active registered customer booking not found."
            });
        }

        const providerLocation = await ProviderLocation.findOne({
            booking: booking._id,
            provider: provider._id
        });

        if (!providerLocation) {
            return res.status(404).json({
                success: false,
                message: "Provider tracking record not found."
            });
        }

        providerLocation.trackingStatus = "stopped";
        providerLocation.sharingStoppedAt = new Date();
        providerLocation.lastUpdated = new Date();

        await providerLocation.save();

        emitTrackingEvent(
            req,
            booking._id,
            "provider-tracking-stopped",
            {
                bookingId: booking._id,
                trackingStatus: "stopped"
            }
        );

        return res.status(200).json({
            success: true,
            message: "Live location sharing stopped successfully."
        });

    } catch (error) {
        console.error("Stop Provider Tracking Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to stop location sharing."
        });
    }
};

// Mark Provider as Arrived
const markProviderArrived = async (req, res) => {
    try {
        const { bookingId } = req.body;

        const provider = await ServiceProvider.findOne({
            user: req.user._id,
            profileCompleted: true
        });

        if (!provider) {
            return res.status(404).json({
                success: false,
                message: "Provider profile not found."
            });
        }

        const booking = await getTrackingBooking(bookingId, provider._id);

        if (!booking) {
            return res.status(404).json({
                success: false,
                message: "Active registered customer booking not found."
            });
        }

        const providerLocation = await ProviderLocation.findOne({
            booking: booking._id,
            provider: provider._id,
            trackingStatus: "sharing"
        });

        if (!providerLocation) {
            return res.status(400).json({
                success: false,
                message: "Start GPS tracking before marking arrival."
            });
        }

        const now = new Date();

        providerLocation.trackingStatus = "arrived";
        providerLocation.arrivedAt = now;
        providerLocation.sharingStoppedAt = now;
        providerLocation.lastUpdated = now;

        await providerLocation.save();

        const arrivedData = {
            bookingId: booking._id,
            trackingStatus: "arrived",
            arrivedAt: now
        };

        emitTrackingEvent(
            req,
            booking._id,
            "provider-arrived",
            arrivedData
        );

        return res.status(200).json({
            success: true,
            message: "You have been marked as arrived.",
            data: arrivedData
        });

    } catch (error) {
        console.error("Mark Provider Arrived Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to mark provider arrival."
        });
    }
};

// Get Provider Live Location for Registered Customer
const getCustomerProviderLocation = async (req, res) => {
    try {
        // Support both route parameter names: :bookingId and :id
        const bookingId = req.params.bookingId || req.params.id;

        if (!bookingId || !mongoose.Types.ObjectId.isValid(bookingId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid booking ID."
            });
        }

        const booking = await Booking.findOne({
            _id: bookingId,
            customerUser: req.user._id,
            providerResponse: "accepted",
            status: { $in: ["accepted", "on_the_way"] }
        }).populate("assignedProvider", "businessName contactNumber");

        if (!booking) {
            return res.status(404).json({
                success: false,
                message: "Active booking not found."
            });
        }

        const providerLocation = await ProviderLocation.findOne({
            booking: booking._id,
            provider: booking.assignedProvider?._id
        });

        return res.status(200).json({
            success: true,
            booking: {
                id: booking._id,
                bookingNumber: booking.bookingNumber,
                status: booking.status,
                location: booking.location
            },
            provider: booking.assignedProvider,
            providerLocation: providerLocation
                ? {
                    latitude: providerLocation.location.coordinates[1],
                    longitude: providerLocation.location.coordinates[0],
                    trackingStatus: providerLocation.trackingStatus,
                    lastUpdated: providerLocation.lastUpdated,
                    arrivedAt: providerLocation.arrivedAt
                }
                : null
        });

    } catch (error) {
        console.error("Get Customer Provider Location Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve provider location."
        });
    }
};

module.exports = {
    startProviderTracking,
    updateProviderLocation,
    stopProviderTracking,
    markProviderArrived,
    getCustomerProviderLocation
};


const mongoose = require("mongoose");
const Booking = require("../models/Booking");
const ServiceProvider = require("../models/ServiceProvider");
const User = require("../models/User");
const { notifyProvider } = require("../utils/notificationUtils");

const BASE_SERVICE_FEE = 1000;
const DISTANCE_CHARGE_PER_KM = 100;

const issueServiceMap = {
    engine_problem: ["engine_repair", "mechanical_repair"],
    battery_problem: ["battery_jump_start"],
    flat_tyre: ["tyre_repair"],
    fuel_empty: ["fuel_delivery"],
    accident: ["towing"],
    overheating: ["engine_repair", "mechanical_repair"],
    electrical_problem: ["electrical_repair"],
    brake_problem: ["mechanical_repair"],
    other: ["other"]
};

const isValidObjectId = (id) => {
    return (
        typeof id === "string" &&
        /^[a-fA-F0-9]{24}$/.test(id)
    );
};

const calculateEstimatedCost = (distance) => {
    return Number(
        (
            BASE_SERVICE_FEE +
            distance * DISTANCE_CHARGE_PER_KM
        ).toFixed(2)
    );
};

const createBooking = async (req, res, registeredCustomer = false) => {
    try {
        const {
            customer,
            vehicle,
            breakdown,
            latitude,
            longitude,
            address
        } = req.body;

        let customerName;
        let customerPhone;
        let customerUser = null;

        if (registeredCustomer) {
            if (!req.user || req.user.role !== "customer") {
                return res.status(403).json({
                    success: false,
                    message: "Only registered customers can use this booking endpoint."
                });
            }

            customerName = req.user.name;
            customerPhone = req.user.phone;
            customerUser = req.user._id;
        } else {
            if (!customer || !customer.name || !customer.phone) {
                return res.status(400).json({
                    success: false,
                    message: "Customer name and contact number are required."
                });
            }

            customerName = customer.name;
            customerPhone = customer.phone;
        }

        if (
            !vehicle ||
            !vehicle.type ||
            !vehicle.registrationNumber ||
            !breakdown ||
            !breakdown.issue
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide all required booking details."
            });
        }

        const name = String(customerName).trim();
        const phone = String(customerPhone).trim();
        const registrationNumber = String(vehicle.registrationNumber).trim();

        if (
            name.length < 2 ||
            name.length > 100 ||
            !/^[a-zA-Z\s.'-]+$/.test(name)
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide a valid customer name."
            });
        }

        if (!/^[0-9+\-\s]{7,20}$/.test(phone)) {
            return res.status(400).json({
                success: false,
                message: "Please provide a valid contact number."
            });
        }

        if (
            registrationNumber.length < 2 ||
            registrationNumber.length > 20
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide a valid vehicle registration number."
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
                message: "Valid GPS coordinates are required."
            });
        }

        const lat = Number(latitude);
        const lng = Number(longitude);

        if (
            lat < -90 ||
            lat > 90 ||
            lng < -180 ||
            lng > 180
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid GPS coordinates."
            });
        }

        const description = breakdown.description || "";

        if (
            typeof description !== "string" ||
            description.length > 1000
        ) {
            return res.status(400).json({
                success: false,
                message: "Breakdown description must not exceed 1000 characters."
            });
        }

        const bookingNumber =
            `VBA-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;

        const bookingData = {
            bookingNumber,
            customer: {
                name,
                phone
            },
            vehicle: {
                type: vehicle.type,
                registrationNumber
            },
            breakdown: {
                issue: breakdown.issue,
                description: description.trim()
            },
            location: {
                type: "Point",
                coordinates: [lng, lat],
                address: typeof address === "string" ? address.trim() : ""
            }
        };

        if (customerUser) {
            bookingData.customerUser = customerUser;
        }

        const booking = await Booking.create(bookingData);

        return res.status(201).json({
            success: true,
            message: registeredCustomer
                ? "Customer booking created successfully."
                : "Breakdown assistance booking created successfully.",
            booking: {
                id: booking._id,
                bookingNumber: booking.bookingNumber,
                customer: booking.customer,
                vehicle: booking.vehicle,
                breakdown: booking.breakdown,
                location: booking.location,
                status: booking.status,
                createdAt: booking.createdAt
            }
        });

    } catch (error) {
        console.error("Create Booking Error:", error);

        if (error instanceof mongoose.Error.ValidationError) {
            return res.status(400).json({
                success: false,
                message: error.message
            });
        }

        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "Booking number already exists. Please try again."
            });
        }

        return res.status(500).json({
            success: false,
            message: "Unable to create booking. Please try again."
        });
    }
};

const createGuestBooking = async (req, res) => {
    return createBooking(req, res, false);
};

const createCustomerBooking = async (req, res) => {
    return createBooking(req, res, true);
};

const getCustomerBookingHistory = async (req, res) => {
    try {
        const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
        const limit = Math.min(
            100,
            Math.max(1, Number.parseInt(req.query.limit, 10) || 10)
        );

        const validStatuses = [
            "pending",
            "accepted",
            "on_the_way",
            "in_progress",
            "completed",
            "cancelled",
            "rejected"
        ];

        const filters = {
            customerUser: req.user._id
        };

        if (req.query.status) {
            if (!validStatuses.includes(req.query.status)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid booking status."
                });
            }

            filters.status = req.query.status;
        }

        const totalBookings = await Booking.countDocuments(filters);

        const bookings = await Booking.find(filters)
            .select(
                "bookingNumber customer vehicle breakdown location assignedProvider providerResponse status estimatedDistance estimatedCost repairCost finalCost paymentStatus createdAt completedAt"
            )
            .populate({
                path: "assignedProvider",
                select: "businessName contactNumber address averageRating totalReviews",
                populate: {
                    path: "user",
                    select: "name phone"
                }
            })
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(limit)
            .lean();

        return res.status(200).json({
            success: true,
            message: "Customer booking history retrieved successfully.",
            count: bookings.length,
            totalBookings,
            currentPage: page,
            totalPages: Math.ceil(totalBookings / limit),
            bookings
        });

    } catch (error) {
        console.error("Get Customer Booking History Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve customer booking history."
        });
    }
};

const getCustomerBookingDetails = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid booking ID."
            });
        }

        const booking = await Booking.findOne({
            _id: id,
            customerUser: req.user._id
        })
            .select(
                "bookingNumber customer vehicle breakdown location assignedProvider providerResponse status estimatedDistance estimatedCost repairCost finalCost paymentStatus createdAt completedAt"
            )
            .populate({
                path: "assignedProvider",
                select: "businessName description contactNumber address averageRating totalReviews",
                populate: {
                    path: "user",
                    select: "name phone"
                }
            })
            .lean();

        if (!booking) {
            return res.status(404).json({
                success: false,
                message: "Booking not found in your account."
            });
        }

        return res.status(200).json({
            success: true,
            message: "Booking details retrieved successfully.",
            booking
        });

    } catch (error) {
        console.error("Get Customer Booking Details Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve booking details."
        });
    }
};

const trackGuestBooking = async (req, res) => {
    try {
        const { bookingNumber, phone } = req.body;

        if (
            typeof bookingNumber !== "string" ||
            !bookingNumber.trim() ||
            typeof phone !== "string" ||
            !phone.trim()
        ) {
            return res.status(400).json({
                success: false,
                message: "Booking number and contact number are required."
            });
        }

        const booking = await Booking.findOne({
            bookingNumber: bookingNumber.trim().toUpperCase(),
            "customer.phone": phone.trim()
        })
            .select(
                "bookingNumber customer vehicle breakdown location status providerResponse assignedProvider estimatedDistance estimatedCost repairCost finalCost paymentStatus createdAt completedAt"
            )
            .populate({
                path: "assignedProvider",
                select: "businessName description contactNumber address averageRating totalReviews",
                populate: {
                    path: "user",
                    select: "name phone"
                }
            })
            .lean();

        if (!booking) {
            return res.status(404).json({
                success: false,
                message: "Booking not found. Please check your booking number and contact number."
            });
        }

        let providerDetails = null;

        if (booking.assignedProvider) {
            const provider = booking.assignedProvider;

            providerDetails = {
                id: provider._id,
                businessName: provider.businessName,
                description: provider.description,
                providerName: provider.user?.name || null,
                contactNumber: provider.contactNumber,
                providerPhone: provider.user?.phone || null,
                address: provider.address,
                averageRating: provider.averageRating,
                totalReviews: provider.totalReviews
            };
        }

        return res.status(200).json({
            success: true,
            message: "Booking details retrieved successfully.",
            booking: {
                id: booking._id,
                bookingNumber: booking.bookingNumber,
                customer: booking.customer,
                vehicle: booking.vehicle,
                breakdown: booking.breakdown,
                location: booking.location,
                status: booking.status,
                providerResponse: booking.providerResponse,
                assignedProvider: providerDetails,
                estimatedDistance: booking.estimatedDistance,
                estimatedCost: booking.estimatedCost,
                repairCost: booking.repairCost,
                finalCost: booking.finalCost,
                paymentStatus: booking.paymentStatus,
                createdAt: booking.createdAt,
                completedAt: booking.completedAt
            }
        });

    } catch (error) {
        console.error("Track Guest Booking Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve booking details."
        });
    }
};

const findNearbyProviders = async (req, res) => {
    try {
        const {
            latitude,
            longitude,
            vehicleType,
            issue
        } = req.query;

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
            lat < -90 ||
            lat > 90 ||
            lng < -180 ||
            lng > 180
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid location coordinates."
            });
        }

        const validVehicleTypes = [
            "car",
            "van",
            "bike",
            "three_wheeler",
            "lorry",
            "bus",
            "other"
        ];

        if (vehicleType && !validVehicleTypes.includes(vehicleType)) {
            return res.status(400).json({
                success: false,
                message: "Invalid vehicle type."
            });
        }

        if (issue && !issueServiceMap[issue]) {
            return res.status(400).json({
                success: false,
                message: "Invalid breakdown issue."
            });
        }

        const approvedProviders = await User.find({
            role: "provider",
            accountStatus: "approved",
            verificationStatus: "verified",
            isVerified: true
        }).select("_id");

        const approvedUserIds = approvedProviders.map(user => user._id);

        const filters = {
            user: { $in: approvedUserIds },
            isAvailable: true,
            profileCompleted: true
        };

        if (vehicleType) {
            filters.vehicleTypes = vehicleType;
        }

        if (issue) {
            filters.services = {
                $in: issueServiceMap[issue]
            };
        }

        const providers = await ServiceProvider.find({
            ...filters,
            location: {
                $near: {
                    $geometry: {
                        type: "Point",
                        coordinates: [lng, lat]
                    },
                    $maxDistance: 200000
                }
            }
        })
            .populate("user", "name phone")
            .select(
                "businessName description vehicleTypes services address location serviceRadius contactNumber isAvailable averageRating totalReviews operatingHours"
            )
            .limit(50);

        const results = providers
            .map(provider => {
                const [providerLng, providerLat] = provider.location.coordinates;

                const distance = calculateDistance(
                    lat,
                    lng,
                    providerLat,
                    providerLng
                );

                return {
                    id: provider._id,
                    businessName: provider.businessName,
                    description: provider.description,
                    providerName: provider.user?.name,
                    contactNumber: provider.contactNumber,
                    address: provider.address,
                    vehicleTypes: provider.vehicleTypes,
                    services: provider.services,
                    averageRating: provider.averageRating,
                    totalReviews: provider.totalReviews,
                    operatingHours: provider.operatingHours,
                    distance: Number(distance.toFixed(2))
                };
            })
            .filter(provider => {
                const originalProvider = providers.find(
                    item => item._id.toString() === provider.id.toString()
                );

                return (
                    originalProvider &&
                    provider.distance <= originalProvider.serviceRadius
                );
            })
            .sort((a, b) => {
                if (a.distance !== b.distance) {
                    return a.distance - b.distance;
                }

                return b.averageRating - a.averageRating;
            });

        return res.status(200).json({
            success: true,
            count: results.length,
            message: "Nearby service providers retrieved successfully.",
            providers: results
        });

    } catch (error) {
        console.error("Find Nearby Providers Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to find nearby service providers."
        });
    }
};

const sendBookingRequest = async (req, res) => {
    try {
        const { bookingId, providerId, phone } = req.body;

        const isRegisteredCustomer =
            req.user && req.user.role === "customer";

        if (req.user && req.user.role !== "customer") {
            return res.status(403).json({
                success: false,
                message: "Only customers can send booking requests."
            });
        }

        if (
            !isValidObjectId(bookingId) ||
            !isValidObjectId(providerId)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid booking ID or provider ID."
            });
        }

        let bookingFilter = {
            _id: bookingId
        };

        if (isRegisteredCustomer) {
            bookingFilter.customerUser = req.user._id;
        } else {
            if (
                typeof phone !== "string" ||
                !phone.trim() ||
                !/^[0-9+\-\s]{7,20}$/.test(phone.trim())
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Please provide a valid customer contact number."
                });
            }

            bookingFilter["customer.phone"] = phone.trim();
        }

        const booking = await Booking.findOne(bookingFilter);

        if (!booking) {
            return res.status(404).json({
                success: false,
                message: isRegisteredCustomer
                    ? "Booking not found in your account."
                    : "Booking not found or customer contact number is incorrect."
            });
        }

        if (
            booking.status !== "pending" ||
            booking.assignedProvider ||
            (
                booking.providerResponse &&
                booking.providerResponse !== "not_sent"
            )
        ) {
            return res.status(409).json({
                success: false,
                message: "Booking is unavailable or already assigned."
            });
        }

        const provider = await ServiceProvider.findById(providerId);

        if (!provider) {
            return res.status(404).json({
                success: false,
                message: "Selected service provider not found."
            });
        }

        if (!provider.isAvailable) {
            return res.status(409).json({
                success: false,
                message: "Selected service provider is unavailable."
            });
        }

        if (!provider.profileCompleted) {
            return res.status(400).json({
                success: false,
                message: "Selected service provider profile is incomplete."
            });
        }

        const approvedUser = await User.findOne({
            _id: provider.user,
            role: "provider",
            accountStatus: "approved",
            verificationStatus: "verified",
            isVerified: true
        });

        if (!approvedUser) {
            return res.status(403).json({
                success: false,
                message: "Selected service provider is not approved and verified."
            });
        }

        if (!provider.vehicleTypes.includes(booking.vehicle.type)) {
            return res.status(400).json({
                success: false,
                message: "Provider does not support this vehicle type."
            });
        }

        const requiredServices =
            issueServiceMap[booking.breakdown.issue] || [];

        const hasMatchingService = provider.services.some(
            service => requiredServices.includes(service)
        );

        if (!hasMatchingService) {
            return res.status(400).json({
                success: false,
                message: "Provider does not offer the required breakdown service."
            });
        }

        if (
            !booking.location ||
            !Array.isArray(booking.location.coordinates) ||
            booking.location.coordinates.length !== 2 ||
            !provider.location ||
            !Array.isArray(provider.location.coordinates) ||
            provider.location.coordinates.length !== 2
        ) {
            return res.status(400).json({
                success: false,
                message: "Booking or provider location is invalid."
            });
        }

        const [providerLng, providerLat] = provider.location.coordinates;
        const [customerLng, customerLat] = booking.location.coordinates;

        const distance = calculateDistance(
            customerLat,
            customerLng,
            providerLat,
            providerLng
        );

        if (distance > provider.serviceRadius) {
            return res.status(400).json({
                success: false,
                message: "Selected provider is outside their service radius."
            });
        }

        const estimatedDistance = Number(distance.toFixed(2));
        const estimatedCost = calculateEstimatedCost(estimatedDistance);

        const updateFilter = {
            _id: booking._id,
            status: "pending",
            assignedProvider: null,
            providerResponse: {
                $in: ["not_sent", null]
            }
        };

        if (isRegisteredCustomer) {
            updateFilter.customerUser = req.user._id;
        } else {
            updateFilter["customer.phone"] = phone.trim();
        }

        const updatedBooking = await Booking.findOneAndUpdate(
            updateFilter,
            {
                $set: {
                    assignedProvider: provider._id,
                    providerResponse: "pending",
                    estimatedDistance,
                    estimatedCost
                }
            },
            {
                returnDocument: "after",
                runValidators: true
            }
        );

        if (!updatedBooking) {
            return res.status(409).json({
                success: false,
                message: "Booking could not be assigned. It may already be assigned to another provider."
            });
        }

        await notifyProvider({
            providerUserId: approvedUser._id,
            title: "New Booking Request",
            message: `You have received a new booking request (${updatedBooking.bookingNumber}) from ${updatedBooking.customer.name}. Please review and respond.`,
            type: "booking_request",
            relatedBooking: updatedBooking._id
        });

        return res.status(200).json({
            success: true,
            message: "Booking request sent to the selected provider.",
            booking: {
                id: updatedBooking._id,
                bookingNumber: updatedBooking.bookingNumber,
                assignedProvider: updatedBooking.assignedProvider,
                providerResponse: updatedBooking.providerResponse,
                status: updatedBooking.status,
                estimatedDistance: updatedBooking.estimatedDistance,
                estimatedCost: updatedBooking.estimatedCost
            }
        });

    } catch (error) {
        console.error("Send Booking Request Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to send booking request."
        });
    }
};

const getProviderBookingRequests = async (req, res) => {
    try {
        const provider = await ServiceProvider.findOne({
            user: req.user._id,
            profileCompleted: true
        });

        if (!provider) {
            return res.status(404).json({
                success: false,
                message: "Service provider profile not found."
            });
        }

        const bookings = await Booking.find({
            assignedProvider: provider._id
        })
            .select(
                "bookingNumber customer vehicle breakdown location estimatedDistance estimatedCost repairCost finalCost status providerResponse createdAt completedAt paymentStatus paymentMethod paymentReference paymentConfirmedBy paymentConfirmedAt paidAt"
            )
            .sort({ createdAt: -1 })
            .lean();

        return res.status(200).json({
            success: true,
            count: bookings.length,
            message: "Provider bookings retrieved successfully.",
            bookings
        });

    } catch (error) {
        console.error("Get Provider Booking Requests Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve provider bookings."
        });
    }
};

const calculateDistance = (lat1, lon1, lat2, lon2) => {
    const earthRadius = 6371;

    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;

    const a =
        Math.sin(dLat / 2) ** 2 +
        Math.cos(lat1 * Math.PI / 180) *
        Math.cos(lat2 * Math.PI / 180) *
        Math.sin(dLon / 2) ** 2;

    const c = 2 * Math.atan2(
        Math.sqrt(a),
        Math.sqrt(1 - a)
    );

    return earthRadius * c;
};

module.exports = {
    createGuestBooking,
    createCustomerBooking,
    getCustomerBookingHistory,
    getCustomerBookingDetails,
    trackGuestBooking,
    findNearbyProviders,
    sendBookingRequest,
    getProviderBookingRequests
};

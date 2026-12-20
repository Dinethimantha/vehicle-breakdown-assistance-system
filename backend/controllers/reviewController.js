
const mongoose = require("mongoose");

const Review = require("../models/Review");
const Booking = require("../models/Booking");
const ServiceProvider = require("../models/ServiceProvider");

// Create a customer review
const createReview = async (req, res) => {
    try {
        const { bookingId, phone, rating, comment } = req.body;

        const isRegisteredCustomer = Boolean(req.user);

        if (isRegisteredCustomer && req.user.role !== "customer") {
            return res.status(403).json({
                success: false,
                message: "Only customers can submit reviews."
            });
        }

        if (!bookingId || rating === undefined) {
            return res.status(400).json({
                success: false,
                message: "Booking ID and rating are required."
            });
        }

        if (!mongoose.Types.ObjectId.isValid(bookingId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid booking ID."
            });
        }

        const numericRating = Number(rating);

        if (
            !Number.isInteger(numericRating) ||
            numericRating < 1 ||
            numericRating > 5
        ) {
            return res.status(400).json({
                success: false,
                message: "Rating must be a whole number between 1 and 5."
            });
        }

        if (
            comment !== undefined &&
            (typeof comment !== "string" || comment.trim().length > 1000)
        ) {
            return res.status(400).json({
                success: false,
                message: "Comment must be a text value with a maximum of 1000 characters."
            });
        }

        let bookingFilter = {
            _id: bookingId,
            status: "completed"
        };

        if (isRegisteredCustomer) {
            bookingFilter.customerUser = req.user._id;
        } else {
            if (!phone || !String(phone).trim()) {
                return res.status(400).json({
                    success: false,
                    message: "Customer phone number is required."
                });
            }

            bookingFilter["customer.phone"] = String(phone).trim();
        }

        const booking = await Booking.findOne(bookingFilter);

        if (!booking) {
            return res.status(404).json({
                success: false,
                message: isRegisteredCustomer
                    ? "Completed booking not found in your account."
                    : "Completed booking not found or customer details are incorrect."
            });
        }

        if (!booking.assignedProvider) {
            return res.status(400).json({
                success: false,
                message: "This booking does not have an assigned service provider."
            });
        }

        const existingReview = await Review.findOne({
            booking: booking._id
        });

        if (existingReview) {
            return res.status(409).json({
                success: false,
                message: "You have already submitted a review for this booking."
            });
        }

        const review = await Review.create({
            booking: booking._id,
            provider: booking.assignedProvider,
            customerName: booking.customer.name,
            customerPhone: booking.customer.phone,
            rating: numericRating,
            comment: comment ? comment.trim() : ""
        });

        const ratingSummary = await Review.aggregate([
            {
                $match: {
                    provider: booking.assignedProvider
                }
            },
            {
                $group: {
                    _id: null,
                    averageRating: {
                        $avg: "$rating"
                    },
                    totalReviews: {
                        $sum: 1
                    }
                }
            }
        ]);

        if (ratingSummary.length > 0) {
            await ServiceProvider.findByIdAndUpdate(
                booking.assignedProvider,
                {
                    $set: {
                        averageRating: Number(
                            ratingSummary[0].averageRating.toFixed(1)
                        ),
                        totalReviews: ratingSummary[0].totalReviews
                    }
                }
            );
        }

        return res.status(201).json({
            success: true,
            message: "Review submitted successfully.",
            review: {
                id: review._id,
                booking: review.booking,
                provider: review.provider,
                customerName: review.customerName,
                rating: review.rating,
                comment: review.comment,
                createdAt: review.createdAt
            },
            providerRating: {
                averageRating: Number(
                    ratingSummary[0].averageRating.toFixed(1)
                ),
                totalReviews: ratingSummary[0].totalReviews
            }
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "You have already submitted a review for this booking."
            });
        }

        console.error("Create Review Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to submit review."
        });
    }
};

// Get reviews submitted by the logged-in customer
const getCustomerReviewStatus = async (req, res) => {
    try {
        const customerId = req.user._id;

        const customerBookings = await Booking.find({
            customerUser: customerId
        }).select("_id").lean();

        const bookingIds = customerBookings.map(
            (booking) => booking._id
        );

        const reviews = await Review.find({
            booking: { $in: bookingIds }
        })
            .select("booking")
            .lean();

        const reviewedBookingIds = reviews.map(
            (review) => String(review.booking)
        );

        return res.status(200).json({
            success: true,
            reviewedBookingIds
        });

    } catch (error) {
        console.error("Get Customer Review Status Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to retrieve customer review status."
        });
    }
};

// Get reviews for a service provider
const getProviderReviews = async (req, res) => {
    try {
        const { providerId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(providerId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid service provider ID."
            });
        }

        const provider = await ServiceProvider.findById(providerId)
            .select("businessName averageRating totalReviews");

        if (!provider) {
            return res.status(404).json({
                success: false,
                message: "Service provider not found."
            });
        }

        const reviews = await Review.find({
            provider: providerId
        })
            .select("customerName rating comment createdAt")
            .sort({ createdAt: -1 })
            .lean();

        return res.status(200).json({
            success: true,
            message: "Provider reviews retrieved successfully.",
            provider: {
                id: provider._id,
                businessName: provider.businessName,
                averageRating: provider.averageRating,
                totalReviews: provider.totalReviews
            },
            count: reviews.length,
            reviews
        });

    } catch (error) {
        console.error("Get Provider Reviews Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to retrieve provider reviews."
        });
    }
};

// Get all customer reviews for admin
const getAllReviews = async (req, res) => {
    try {
        const reviews = await Review.find()
            .populate({
                path: "booking",
                select: "bookingNumber status createdAt"
            })
            .populate({
                path: "provider",
                select: "businessName averageRating totalReviews"
            })
            .sort({ createdAt: -1 })
            .lean();

        const formattedReviews = reviews.map((review) => ({
            _id: review._id,
            booking: review.booking,
            bookingNumber: review.booking?.bookingNumber || "N/A",
            bookingStatus: review.booking?.status || "N/A",
            provider: review.provider,
            providerName: review.provider?.businessName || "N/A",
            customerName: review.customerName,
            customerPhone: review.customerPhone,
            rating: review.rating,
            comment: review.comment,
            createdAt: review.createdAt
        }));

        return res.status(200).json({
            success: true,
            message: "All customer reviews retrieved successfully.",
            count: formattedReviews.length,
            reviews: formattedReviews
        });

    } catch (error) {
        console.error("Get All Reviews Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to retrieve customer reviews."
        });
    }
};

module.exports = {
    createReview,
    getCustomerReviewStatus,
    getProviderReviews,
    getAllReviews
};

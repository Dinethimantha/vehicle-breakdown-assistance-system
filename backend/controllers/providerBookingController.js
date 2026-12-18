
const Booking = require("../models/Booking");
const ServiceProvider = require("../models/ServiceProvider");
const { createBookingCommission } = require("../utils/commissionUtils");
const {
    notifyAdmins,
    notifyCustomer
} = require("../utils/notificationUtils");

console.log("PROVIDER BOOKING CONTROLLER LOADED");

// Accept booking request
const acceptBookingRequest = async (req, res) => {
    try {
        const { bookingId } = req.params;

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

        const booking = await Booking.findOneAndUpdate(
            {
                _id: bookingId,
                assignedProvider: provider._id,
                providerResponse: "pending",
                status: "pending"
            },
            {
                $set: {
                    providerResponse: "accepted",
                    status: "accepted"
                }
            },
            {
                returnDocument: "after",
                runValidators: true
            }
        );

        if (!booking) {
            return res.status(409).json({
                success: false,
                message: "Booking request not found or already processed."
            });
        }

        await notifyAdmins({
            title: "Booking Request Accepted",
            message: `${provider.businessName} has accepted booking ${booking.bookingNumber} from ${booking.customer.name}.`,
            type: "booking_accepted",
            relatedBooking: booking._id
        });

        await notifyCustomer({
            customerUserId: booking.customerUser,
            title: "Booking Request Accepted",
            message: `${provider.businessName} has accepted your booking ${booking.bookingNumber}. The provider will be on the way shortly.`,
            type: "booking_accepted",
            relatedBooking: booking._id
        });

        return res.status(200).json({
            success: true,
            message: "Booking request accepted successfully.",
            booking: {
                id: booking._id,
                bookingNumber: booking.bookingNumber,
                providerResponse: booking.providerResponse,
                status: booking.status
            }
        });

    } catch (error) {
        console.error("Accept Booking Request Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to accept booking request."
        });
    }
};

// Reject booking request
const rejectBookingRequest = async (req, res) => {
    try {
        const { bookingId } = req.params;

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

        const booking = await Booking.findOneAndUpdate(
            {
                _id: bookingId,
                assignedProvider: provider._id,
                providerResponse: "pending",
                status: "pending"
            },
            {
                $set: {
                    assignedProvider: null,
                    providerResponse: "not_sent",
                    status: "pending",
                    estimatedDistance: null
                }
            },
            {
                returnDocument: "after",
                runValidators: true
            }
        );

        if (!booking) {
            return res.status(409).json({
                success: false,
                message: "Booking request not found or already processed."
            });
        }

        await notifyAdmins({
            title: "Booking Request Rejected",
            message: `${provider.businessName} has rejected booking ${booking.bookingNumber} from ${booking.customer.name}. The booking is available for another provider.`,
            type: "booking_rejected",
            relatedBooking: booking._id
        });

        await notifyCustomer({
            customerUserId: booking.customerUser,
            title: "Provider Unavailable",
            message: `${provider.businessName} could not accept your booking ${booking.bookingNumber}. Your booking is now available for another provider.`,
            type: "booking_rejected",
            relatedBooking: booking._id
        });

        return res.status(200).json({
            success: true,
            message: "Booking request rejected successfully. The booking is available for another provider.",
            booking: {
                id: booking._id,
                bookingNumber: booking.bookingNumber,
                providerResponse: booking.providerResponse,
                status: booking.status,
                assignedProvider: booking.assignedProvider
            }
        });

    } catch (error) {
        console.error("Reject Booking Request Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to reject booking request."
        });
    }
};

// Retry commission creation for completed bookings
const retryBookingCommission = async (booking, res) => {
    try {
        const commission = await createBookingCommission(booking);

        return res.status(200).json({
            success: true,
            message: "Booking is already completed. Commission verified successfully.",
            booking: {
                id: booking._id,
                bookingNumber: booking.bookingNumber,
                status: booking.status,
                finalCost: booking.finalCost,
                completedAt: booking.completedAt
            },
            commission: {
                commissionRate: commission.commissionRate,
                commissionAmount: commission.commissionAmount,
                providerAmount: commission.providerAmount,
                paymentStatus: commission.paymentStatus
            }
        });

    } catch (error) {
        console.error("Commission Retry Error:", error);

        return res.status(500).json({
            success: false,
            message: "Booking is completed, but commission creation failed. Please retry again.",
            booking: {
                id: booking._id,
                bookingNumber: booking.bookingNumber,
                status: booking.status,
                finalCost: booking.finalCost
            }
        });
    }
};

// Update booking status
const updateBookingStatus = async (req, res) => {
    try {
        const { bookingId } = req.params;
        const { status: nextStatus, finalCost } = req.body;

        console.log("UPDATE BOOKING STATUS CALLED:", {
            bookingId,
            nextStatus,
            providerUserId: req.user._id
        });

        const allowedStatuses = [
            "on_the_way",
            "in_progress",
            "completed"
        ];

        if (!allowedStatuses.includes(nextStatus)) {
            return res.status(400).json({
                success: false,
                message: "Invalid booking status."
            });
        }

        let numericFinalCost = null;

        if (nextStatus === "completed") {
            numericFinalCost = Number(finalCost);

            if (
                finalCost === undefined ||
                finalCost === null ||
                finalCost === "" ||
                !Number.isFinite(numericFinalCost) ||
                numericFinalCost <= 0
            ) {
                return res.status(400).json({
                    success: false,
                    message: "A valid final cost greater than zero is required to complete the booking."
                });
            }
        }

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

        const booking = await Booking.findOne({
            _id: bookingId,
            assignedProvider: provider._id,
            providerResponse: "accepted"
        });

        if (!booking) {
            return res.status(404).json({
                success: false,
                message: "Accepted booking not found for this provider."
            });
        }

        // Allow retry when the booking is already completed
        if (booking.status === "completed") {
            if (nextStatus !== "completed") {
                return res.status(409).json({
                    success: false,
                    message: "Completed bookings cannot be moved to another status."
                });
            }

            return retryBookingCommission(booking, res);
        }

        const validTransitions = {
            accepted: "on_the_way",
            on_the_way: "in_progress",
            in_progress: "completed"
        };

        if (validTransitions[booking.status] !== nextStatus) {
            return res.status(409).json({
                success: false,
                message: `Cannot change booking status from ${booking.status} to ${nextStatus}.`
            });
        }

        const updateFields = {
            status: nextStatus
        };

        if (nextStatus === "completed") {
            updateFields.completedAt = new Date();
            updateFields.finalCost = numericFinalCost;
        }

        const updatedBooking = await Booking.findOneAndUpdate(
            {
                _id: booking._id,
                assignedProvider: provider._id,
                providerResponse: "accepted",
                status: booking.status
            },
            {
                $set: updateFields
            },
            {
                returnDocument: "after",
                runValidators: true
            }
        );

        if (!updatedBooking) {
            return res.status(409).json({
                success: false,
                message: "Booking status was changed by another request. Please refresh and try again."
            });
        }

        let commission = null;

        if (nextStatus === "completed") {
            try {
                commission = await createBookingCommission(updatedBooking);
            } catch (commissionError) {
                console.error(
                    "Commission Creation Error:",
                    commissionError
                );

                return res.status(500).json({
                    success: false,
                    message: "Booking was completed, but commission creation failed. Please retry the completed booking to create its commission.",
                    booking: {
                        id: updatedBooking._id,
                        bookingNumber: updatedBooking.bookingNumber,
                        status: updatedBooking.status,
                        finalCost: updatedBooking.finalCost,
                        completedAt: updatedBooking.completedAt
                    }
                });
            }

            await notifyAdmins({
                title: "Booking Completed",
                message: `${provider.businessName} has completed booking ${updatedBooking.bookingNumber} for ${updatedBooking.customer.name}. Final cost: Rs. ${updatedBooking.finalCost}.`,
                type: "booking_completed",
                relatedBooking: updatedBooking._id
            });
        }

        const customerNotificationMessages = {
            on_the_way: {
                title: "Provider Is On The Way",
                message: `${provider.businessName} is on the way to assist you with booking ${updatedBooking.bookingNumber}.`,
                type: "booking_on_the_way"
            },
            in_progress: {
                title: "Service In Progress",
                message: `${provider.businessName} has started working on your vehicle for booking ${updatedBooking.bookingNumber}.`,
                type: "booking_in_progress"
            },
            completed: {
                title: "Service Completed",
                message: `Your booking ${updatedBooking.bookingNumber} has been completed by ${provider.businessName}. Final cost: Rs. ${updatedBooking.finalCost}. You can now submit a review.`,
                type: "booking_completed"
            }
        };

        const customerNotification =
            customerNotificationMessages[nextStatus];

        if (customerNotification) {
            const notification = await notifyCustomer({
                customerUserId: updatedBooking.customerUser,
                title: customerNotification.title,
                message: customerNotification.message,
                type: customerNotification.type,
                relatedBooking: updatedBooking._id
            });

            console.log("CUSTOMER STATUS NOTIFICATION RESULT:", {
                bookingId: updatedBooking._id,
                customerUserId: updatedBooking.customerUser,
                type: customerNotification.type,
                created: Boolean(notification)
            });
        }

        return res.status(200).json({
            success: true,
            message: `Booking status updated to ${nextStatus} successfully.`,
            booking: {
                id: updatedBooking._id,
                bookingNumber: updatedBooking.bookingNumber,
                status: updatedBooking.status,
                providerResponse: updatedBooking.providerResponse,
                finalCost: updatedBooking.finalCost,
                completedAt: updatedBooking.completedAt
            },
            commission: commission ? {
                commissionRate: commission.commissionRate,
                commissionAmount: commission.commissionAmount,
                providerAmount: commission.providerAmount,
                paymentStatus: commission.paymentStatus
            } : null
        });

    } catch (error) {
        console.error("Update Booking Status Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to update booking status."
        });
    }
};

module.exports = {
    acceptBookingRequest,
    rejectBookingRequest,
    updateBookingStatus
};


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
                estimatedCost: booking.estimatedCost,
                repairCost: booking.repairCost,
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
        const { status: nextStatus, repairCost } = req.body;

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

        let numericRepairCost = null;

        if (nextStatus === "completed") {
            numericRepairCost = Number(repairCost);

            if (
                repairCost === undefined ||
                repairCost === null ||
                repairCost === "" ||
                !Number.isFinite(numericRepairCost) ||
                numericRepairCost <= 0
            ) {
                return res.status(400).json({
                    success: false,
                    message: "A valid repair cost greater than zero is required to complete the booking."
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
            const estimatedCost = Number(booking.estimatedCost || 0);

            const totalCost = Number(
                (estimatedCost + numericRepairCost).toFixed(2)
            );

            updateFields.completedAt = new Date();
            updateFields.repairCost = numericRepairCost;
            updateFields.finalCost = totalCost;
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
                        estimatedCost: updatedBooking.estimatedCost,
                        repairCost: updatedBooking.repairCost,
                        finalCost: updatedBooking.finalCost,
                        completedAt: updatedBooking.completedAt
                    }
                });
            }

            await notifyAdmins({
                title: "Booking Completed",
                message: `${provider.businessName} has completed booking ${updatedBooking.bookingNumber} for ${updatedBooking.customer.name}. Total cost: Rs. ${updatedBooking.finalCost}.`,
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
                message: `Your booking ${updatedBooking.bookingNumber} has been completed by ${provider.businessName}. Total cost: Rs. ${updatedBooking.finalCost}. You can now submit a review.`,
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
                estimatedCost: updatedBooking.estimatedCost,
                repairCost: updatedBooking.repairCost,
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

// Confirm manual payment received by provider
const confirmManualPayment = async (req, res) => {
    try {
        const { bookingId } = req.params;
        const { paymentMethod, paymentReference } = req.body;

        const allowedPaymentMethods = [
            "cash",
            "bank_transfer"
        ];

        if (!allowedPaymentMethods.includes(paymentMethod)) {
            return res.status(400).json({
                success: false,
                message: "Select a valid manual payment method."
            });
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
            providerResponse: "accepted",
            status: "completed"
        });

        if (!booking) {
            return res.status(404).json({
                success: false,
                message: "Completed booking not found for this provider."
            });
        }

        if (!booking.finalCost || booking.finalCost <= 0) {
            return res.status(400).json({
                success: false,
                message: "A valid booking amount is required before confirming payment."
            });
        }

        if (booking.paymentStatus === "paid") {
            return res.status(409).json({
                success: false,
                message: "Payment has already been confirmed for this booking."
            });
        }

        const reference = String(paymentReference || "").trim();

        if (reference.length > 100) {
            return res.status(400).json({
                success: false,
                message: "Payment reference cannot exceed 100 characters."
            });
        }

        const updatedBooking = await Booking.findOneAndUpdate(
            {
                _id: booking._id,
                assignedProvider: provider._id,
                providerResponse: "accepted",
                status: "completed",
                paymentStatus: "pending"
            },
            {
                $set: {
                    paymentStatus: "paid",
                    paymentMethod,
                    paymentReference:
                        paymentMethod === "bank_transfer" ? reference : "",
                    paymentConfirmedBy: req.user._id,
                    paymentConfirmedAt: new Date(),
                    paidAt: new Date()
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
                message: "Payment status was changed by another request. Please refresh and try again."
            });
        }

        await notifyCustomer({
            customerUserId: updatedBooking.customerUser,
            title: "Payment Confirmed",
            message: `Your ${paymentMethod === "cash" ? "cash" : "bank transfer"} payment of Rs. ${updatedBooking.finalCost} for booking ${updatedBooking.bookingNumber} has been confirmed by ${provider.businessName}.`,
            type: "payment_confirmed",
            relatedBooking: updatedBooking._id
        });

        await notifyAdmins({
            title: "Customer Payment Confirmed",
            message: `${provider.businessName} confirmed ${paymentMethod === "cash" ? "cash" : "bank transfer"} payment of Rs. ${updatedBooking.finalCost} for booking ${updatedBooking.bookingNumber}.`,
            type: "payment_confirmed",
            relatedBooking: updatedBooking._id
        });

        return res.status(200).json({
            success: true,
            message: "Manual payment confirmed successfully.",
            booking: {
                id: updatedBooking._id,
                bookingNumber: updatedBooking.bookingNumber,
                paymentStatus: updatedBooking.paymentStatus,
                paymentMethod: updatedBooking.paymentMethod,
                paymentReference: updatedBooking.paymentReference,
                paymentConfirmedAt: updatedBooking.paymentConfirmedAt,
                paidAt: updatedBooking.paidAt,
                finalCost: updatedBooking.finalCost
            }
        });

    } catch (error) {
        console.error("Confirm Manual Payment Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to confirm manual payment."
        });
    }
};

module.exports = {
    acceptBookingRequest,
    rejectBookingRequest,
    updateBookingStatus,
    confirmManualPayment
};

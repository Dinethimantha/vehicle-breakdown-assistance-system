
const mongoose = require("mongoose");
const Commission = require("../models/Commission");
const CommissionPayment = require("../models/CommissionPayment");

// Get all commission records
const getAllCommissions = async (req, res) => {
    try {
        const {
            paymentStatus,
            providerId,
            page = 1,
            limit = 10
        } = req.query;

        const pageNumber = Math.max(1, parseInt(page, 10) || 1);
        const limitNumber = Math.min(
            100,
            Math.max(1, parseInt(limit, 10) || 10)
        );

        const filter = {};

        if (paymentStatus) {
            if (!["pending", "paid", "cancelled"].includes(paymentStatus)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid payment status."
                });
            }

            filter.paymentStatus = paymentStatus;
        }

        if (providerId) {
            if (!mongoose.Types.ObjectId.isValid(providerId)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid service provider ID."
                });
            }

            filter.provider = providerId;
        }

        const totalRecords = await Commission.countDocuments(filter);

        const commissions = await Commission.find(filter)
            .populate({
                path: "provider",
                select: "businessName contactNumber averageRating totalReviews"
            })
            .sort({ createdAt: -1 })
            .skip((pageNumber - 1) * limitNumber)
            .limit(limitNumber)
            .lean();

        return res.status(200).json({
            success: true,
            message: "Commission records retrieved successfully.",
            pagination: {
                currentPage: pageNumber,
                totalPages: Math.ceil(totalRecords / limitNumber),
                totalRecords,
                limit: limitNumber
            },
            count: commissions.length,
            commissions
        });

    } catch (error) {
        console.error("Get All Commissions Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to retrieve commission records."
        });
    }
};

// Get commission summary
const getCommissionSummary = async (req, res) => {
    try {
        const [commissionSummary, paymentSummary] = await Promise.all([
            Commission.aggregate([
                {
                    $group: {
                        _id: null,
                        totalBookings: { $sum: 1 },

                        totalBookingAmount: {
                            $sum: {
                                $cond: [
                                    { $ne: ["$paymentStatus", "cancelled"] },
                                    "$finalCost",
                                    0
                                ]
                            }
                        },

                        totalCommission: {
                            $sum: {
                                $cond: [
                                    { $ne: ["$paymentStatus", "cancelled"] },
                                    "$commissionAmount",
                                    0
                                ]
                            }
                        },

                        totalProviderAmount: {
                            $sum: {
                                $cond: [
                                    { $ne: ["$paymentStatus", "cancelled"] },
                                    "$providerAmount",
                                    0
                                ]
                            }
                        },

                        pendingCommission: {
                            $sum: {
                                $cond: [
                                    { $eq: ["$paymentStatus", "pending"] },
                                    "$commissionAmount",
                                    0
                                ]
                            }
                        },

                        legacyPaidCommission: {
                            $sum: {
                                $cond: [
                                    { $eq: ["$paymentStatus", "paid"] },
                                    "$commissionAmount",
                                    0
                                ]
                            }
                        },

                        cancelledCommission: {
                            $sum: {
                                $cond: [
                                    { $eq: ["$paymentStatus", "cancelled"] },
                                    "$commissionAmount",
                                    0
                                ]
                            }
                        }
                    }
                }
            ]),

            CommissionPayment.aggregate([
                {
                    $group: {
                        _id: null,

                        approvedPaymentAmount: {
                            $sum: {
                                $cond: [
                                    { $eq: ["$paymentStatus", "approved"] },
                                    "$amount",
                                    0
                                ]
                            }
                        },

                        pendingReceiptAmount: {
                            $sum: {
                                $cond: [
                                    { $eq: ["$paymentStatus", "pending"] },
                                    "$amount",
                                    0
                                ]
                            }
                        },

                        rejectedReceiptAmount: {
                            $sum: {
                                $cond: [
                                    { $eq: ["$paymentStatus", "rejected"] },
                                    "$amount",
                                    0
                                ]
                            }
                        }
                    }
                }
            ])
        ]);

        const commissionData = commissionSummary[0] || {
            totalBookings: 0,
            totalBookingAmount: 0,
            totalCommission: 0,
            totalProviderAmount: 0,
            pendingCommission: 0,
            legacyPaidCommission: 0,
            cancelledCommission: 0
        };

        const paymentData = paymentSummary[0] || {
            approvedPaymentAmount: 0,
            pendingReceiptAmount: 0,
            rejectedReceiptAmount: 0
        };

        const totalPaid =
            commissionData.legacyPaidCommission +
            paymentData.approvedPaymentAmount;

        const outstandingCommission = Math.max(
            commissionData.totalCommission - totalPaid,
            0
        );

        const result = {
            totalBookings: commissionData.totalBookings,
            totalBookingAmount: commissionData.totalBookingAmount,
            totalCommission: commissionData.totalCommission,
            totalProviderAmount: commissionData.totalProviderAmount,

            pendingCommission: commissionData.pendingCommission,

            // Old commissions marked as paid
            legacyPaidCommission: commissionData.legacyPaidCommission,

            // Approved provider receipt payments
            approvedPaymentAmount: paymentData.approvedPaymentAmount,

            // Combined paid amount
            paidCommission: totalPaid,

            // Remaining commission balance
            outstandingCommission,

            // Receipt submissions waiting for admin approval
            pendingReceiptAmount: paymentData.pendingReceiptAmount,

            rejectedReceiptAmount: paymentData.rejectedReceiptAmount,

            cancelledCommission: commissionData.cancelledCommission
        };

        return res.status(200).json({
            success: true,
            message: "Commission summary retrieved successfully.",
            summary: result
        });

    } catch (error) {
        console.error("Get Commission Summary Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to retrieve commission summary."
        });
    }
};

// Mark commission as paid
const markCommissionAsPaid = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid commission ID."
            });
        }

        const commission = await Commission.findById(id);

        if (!commission) {
            return res.status(404).json({
                success: false,
                message: "Commission record not found."
            });
        }

        if (commission.paymentStatus === "paid") {
            return res.status(400).json({
                success: false,
                message: "Commission has already been paid."
            });
        }

        if (commission.paymentStatus === "cancelled") {
            return res.status(400).json({
                success: false,
                message: "Cancelled commission cannot be marked as paid."
            });
        }

        commission.paymentStatus = "paid";
        commission.paidAt = new Date();

        await commission.save();

        return res.status(200).json({
            success: true,
            message: "Commission marked as paid successfully.",
            commission: {
                id: commission._id,
                bookingNumber: commission.bookingNumber,
                commissionAmount: commission.commissionAmount,
                paymentStatus: commission.paymentStatus,
                paidAt: commission.paidAt
            }
        });

    } catch (error) {
        console.error("Mark Commission As Paid Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to update commission payment status."
        });
    }
};

module.exports = {
    getAllCommissions,
    getCommissionSummary,
    markCommissionAsPaid
};

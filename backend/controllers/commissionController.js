
const mongoose = require("mongoose");
const Commission = require("../models/Commission");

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
        const summary = await Commission.aggregate([
            {
                $group: {
                    _id: null,
                    totalBookings: { $sum: 1 },
                    totalBookingAmount: { $sum: "$finalCost" },
                    totalCommission: { $sum: "$commissionAmount" },
                    totalProviderAmount: { $sum: "$providerAmount" },
                    pendingCommission: {
                        $sum: {
                            $cond: [
                                { $eq: ["$paymentStatus", "pending"] },
                                "$commissionAmount",
                                0
                            ]
                        }
                    },
                    paidCommission: {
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
            },
            {
                $project: {
                    _id: 0,
                    totalBookings: 1,
                    totalBookingAmount: 1,
                    totalCommission: 1,
                    totalProviderAmount: 1,
                    pendingCommission: 1,
                    paidCommission: 1,
                    cancelledCommission: 1
                }
            }
        ]);

        const result = summary.length > 0
            ? summary[0]
            : {
                totalBookings: 0,
                totalBookingAmount: 0,
                totalCommission: 0,
                totalProviderAmount: 0,
                pendingCommission: 0,
                paidCommission: 0,
                cancelledCommission: 0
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

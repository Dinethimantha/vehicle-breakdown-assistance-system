
const mongoose = require("mongoose");
const fs = require("fs");
const path = require("path");

const Commission = require("../models/Commission");
const CommissionPayment = require("../models/CommissionPayment");
const ServiceProvider = require("../models/ServiceProvider");

const {
    checkAndUpdateProviderLocks
} = require("../utils/commissionAutoLock");

const getProvider = async (userId) => {
    return ServiceProvider.findOne({ user: userId });
};

// Calculate total paid amount, including legacy commissions.
const getProviderPaidTotal = async (providerId) => {
    const result = await Commission.aggregate([
        {
            $match: {
                provider: new mongoose.Types.ObjectId(providerId),
                paymentStatus: { $ne: "cancelled" }
            }
        },
        {
            $group: {
                _id: null,
                totalPaid: {
                    $sum: {
                        $cond: [
                            { $eq: ["$paidAmount", 0] },
                            {
                                $cond: [
                                    { $eq: ["$paymentStatus", "paid"] },
                                    "$commissionAmount",
                                    0
                                ]
                            },
                            "$paidAmount"
                        ]
                    }
                }
            }
        }
    ]);

    return result[0]?.totalPaid || 0;
};

// Get provider commission summary
const getProviderCommissionSummary = async (req, res) => {
    try {
        const provider = await getProvider(req.user._id);

        if (!provider) {
            return res.status(404).json({
                success: false,
                message: "Provider profile not found."
            });
        }

        const [
            commissions,
            totalPaid,
            pendingPayments
        ] = await Promise.all([
            Commission.aggregate([
                {
                    $match: {
                        provider: provider._id,
                        paymentStatus: { $ne: "cancelled" }
                    }
                },
                {
                    $group: {
                        _id: null,
                        totalCommission: {
                            $sum: "$commissionAmount"
                        },
                        totalBookings: {
                            $sum: 1
                        }
                    }
                }
            ]),

            getProviderPaidTotal(provider._id),

            CommissionPayment.aggregate([
                {
                    $match: {
                        provider: provider._id,
                        paymentStatus: "pending"
                    }
                },
                {
                    $group: {
                        _id: null,
                        total: { $sum: "$amount" }
                    }
                }
            ])
        ]);

        const totalCommission =
            commissions[0]?.totalCommission || 0;

        const totalBookings =
            commissions[0]?.totalBookings || 0;

        const dueAmount = Math.max(
            0,
            totalCommission - totalPaid
        );

        const pendingApprovalAmount =
            pendingPayments[0]?.total || 0;

        return res.status(200).json({
            success: true,
            summary: {
                totalBookings,
                totalCommission,
                totalPaid,
                legacyPaid: totalPaid,
                approvedPayments: 0,
                dueAmount,
                pendingApprovalAmount
            }
        });

    } catch (error) {
        console.error("Provider commission summary error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to load commission summary."
        });
    }
};

// Get provider payment history
const getProviderCommissionPayments = async (req, res) => {
    try {
        const provider = await getProvider(req.user._id);

        if (!provider) {
            return res.status(404).json({
                success: false,
                message: "Provider profile not found."
            });
        }

        const payments = await CommissionPayment.find({
            provider: provider._id
        })
            .sort({ createdAt: -1 })
            .lean();

        return res.status(200).json({
            success: true,
            payments
        });

    } catch (error) {
        console.error("Provider commission payments error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to load payment history."
        });
    }
};

// Submit commission payment receipt
const submitCommissionPayment = async (req, res) => {
    try {
        const provider = await getProvider(req.user._id);

        if (!provider) {
            return res.status(404).json({
                success: false,
                message: "Provider profile not found."
            });
        }

        const amount = Number(req.body.amount);

        const bankReference = String(
            req.body.bankReference || ""
        ).trim();

        if (!Number.isFinite(amount) || amount <= 0) {
            return res.status(400).json({
                success: false,
                message: "Enter a valid payment amount."
            });
        }

        if (!bankReference || bankReference.length > 100) {
            return res.status(400).json({
                success: false,
                message: "Enter a valid bank reference."
            });
        }

        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "Please upload your payment receipt."
            });
        }

        const [
            commissions,
            totalPaid,
            pendingPayments
        ] = await Promise.all([
            Commission.aggregate([
                {
                    $match: {
                        provider: provider._id,
                        paymentStatus: { $ne: "cancelled" }
                    }
                },
                {
                    $group: {
                        _id: null,
                        total: { $sum: "$commissionAmount" }
                    }
                }
            ]),

            getProviderPaidTotal(provider._id),

            CommissionPayment.aggregate([
                {
                    $match: {
                        provider: provider._id,
                        paymentStatus: "pending"
                    }
                },
                {
                    $group: {
                        _id: null,
                        total: { $sum: "$amount" }
                    }
                }
            ])
        ]);

        const totalCommission = commissions[0]?.total || 0;
        const pendingAmount = pendingPayments[0]?.total || 0;

        const availableDue = Math.max(
            0,
            totalCommission - totalPaid - pendingAmount
        );

        if (amount > availableDue + 0.001) {
            fs.unlink(req.file.path, () => {});

            return res.status(400).json({
                success: false,
                message: `Payment amount cannot exceed your available due amount of Rs. ${availableDue.toFixed(2)}.`
            });
        }

        const receipt = path
            .relative(
                path.join(__dirname, "../uploads"),
                req.file.path
            )
            .replace(/\\/g, "/");

        const payment = await CommissionPayment.create({
            provider: provider._id,
            amount,
            paymentMethod: "bank_transfer",
            bankReference,
            receipt,
            paymentStatus: "pending"
        });

        return res.status(201).json({
            success: true,
            message: "Payment submitted successfully. Waiting for admin approval.",
            payment
        });

    } catch (error) {
        if (req.file?.path) {
            fs.unlink(req.file.path, () => {});
        }

        console.error("Commission payment submission error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to submit commission payment."
        });
    }
};

// Get all provider commission payments for admin
const getAllCommissionPayments = async (req, res) => {
    try {
        const { status, search } = req.query;
        const filter = {};

        if (["pending", "approved", "rejected"].includes(status)) {
            filter.paymentStatus = status;
        }

        let payments = await CommissionPayment.find(filter)
            .populate({
                path: "provider",
                select: "businessName contactNumber user",
                populate: {
                    path: "user",
                    select: "name email"
                }
            })
            .populate("reviewedBy", "name email")
            .sort({ createdAt: -1 })
            .lean();

        if (search) {
            const searchText = search.toLowerCase();

            payments = payments.filter((payment) => {
                const providerName =
                    payment.provider?.businessName || "";

                const reference =
                    payment.bankReference || "";

                const email =
                    payment.provider?.user?.email || "";

                return (
                    providerName.toLowerCase().includes(searchText) ||
                    reference.toLowerCase().includes(searchText) ||
                    email.toLowerCase().includes(searchText)
                );
            });
        }

        return res.status(200).json({
            success: true,
            payments
        });

    } catch (error) {
        console.error("Admin commission payments error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to load commission payments."
        });
    }
};

// Allocate approved payment to oldest outstanding commissions.
const allocateApprovedPayment = async (providerId, paymentAmount) => {
    let remainingAmount = Number(paymentAmount);

    const commissions = await Commission.find({
        provider: providerId,
        paymentStatus: "pending"
    }).sort({
        createdAt: 1
    });

    for (const commission of commissions) {
        if (remainingAmount <= 0.001) {
            break;
        }

        const currentPaidAmount = Number(
            commission.paidAmount || 0
        );

        const outstandingAmount = Math.max(
            0,
            commission.commissionAmount - currentPaidAmount
        );

        if (outstandingAmount <= 0.001) {
            continue;
        }

        const allocatedAmount = Math.min(
            remainingAmount,
            outstandingAmount
        );

        const newPaidAmount = Number(
            (currentPaidAmount + allocatedAmount).toFixed(2)
        );

        commission.paidAmount = newPaidAmount;

        if (
            newPaidAmount >= commission.commissionAmount - 0.001
        ) {
            commission.paidAmount = commission.commissionAmount;
            commission.paymentStatus = "paid";
            commission.paidAt = new Date();
        }

        await commission.save();

        remainingAmount = Number(
            (remainingAmount - allocatedAmount).toFixed(2)
        );
    }

    return remainingAmount;
};

// Approve or reject provider payment receipt
const reviewCommissionPayment = async (req, res) => {
    try {
        const { id } = req.params;
        const { action, adminNote } = req.body;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid payment ID."
            });
        }

        if (!["approved", "rejected"].includes(action)) {
            return res.status(400).json({
                success: false,
                message: "Invalid review action."
            });
        }

        const payment = await CommissionPayment.findOneAndUpdate(
            {
                _id: id,
                paymentStatus: "pending"
            },
            {
                $set: {
                    paymentStatus: action,
                    adminNote: String(adminNote || "").trim(),
                    reviewedBy: req.user._id,
                    reviewedAt: new Date()
                }
            },
            {
                new: true,
                runValidators: true
            }
        ).populate("provider", "businessName contactNumber");

        if (!payment) {
            return res.status(404).json({
                success: false,
                message: "Payment not found or already reviewed."
            });
        }

        if (action === "approved") {
            const remainingAmount = await allocateApprovedPayment(
                payment.provider._id,
                payment.amount
            );

            if (remainingAmount > 0.01) {
                console.error(
                    "Commission payment allocation warning:",
                    payment._id,
                    remainingAmount
                );
            }

            // Recheck provider lock after payment approval.
            await checkAndUpdateProviderLocks();
        }

        return res.status(200).json({
            success: true,
            message: `Payment ${action} successfully.`,
            payment
        });

    } catch (error) {
        console.error("Review commission payment error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to review commission payment."
        });
    }
};

// View uploaded payment receipt
const viewCommissionPaymentReceipt = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid payment ID."
            });
        }

        const payment = await CommissionPayment.findById(id);

        if (!payment) {
            return res.status(404).json({
                success: false,
                message: "Commission payment not found."
            });
        }

        if (req.user.role === "provider") {
            const provider = await getProvider(req.user._id);

            if (
                !provider ||
                payment.provider.toString() !== provider._id.toString()
            ) {
                return res.status(403).json({
                    success: false,
                    message: "You are not authorized to view this receipt."
                });
            }
        }

        const uploadsDirectory = path.resolve(
            __dirname,
            "../uploads"
        );

        const receiptPath = path.resolve(
            uploadsDirectory,
            payment.receipt
        );

        if (
            !receiptPath.startsWith(uploadsDirectory + path.sep)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid receipt path."
            });
        }

        if (!fs.existsSync(receiptPath)) {
            return res.status(404).json({
                success: false,
                message: "Receipt file not found."
            });
        }

        return res.sendFile(receiptPath);

    } catch (error) {
        console.error("View commission receipt error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to open receipt."
        });
    }
};

module.exports = {
    getProviderCommissionSummary,
    getProviderCommissionPayments,
    submitCommissionPayment,
    getAllCommissionPayments,
    reviewCommissionPayment,
    viewCommissionPaymentReceipt
};

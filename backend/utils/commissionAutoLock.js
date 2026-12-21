
const Commission = require("../models/Commission");
const ServiceProvider = require("../models/ServiceProvider");
const AdminSettings = require("../models/AdminSettings");

const checkAndUpdateProviderLocks = async () => {
    try {
        const settings = await AdminSettings.findOne({
            key: "global"
        });

        const autoLockEnabled = settings
            ? settings.commissionAutoLockEnabled
            : true;

        // Disable automatic locks without affecting manual locks.
        if (!autoLockEnabled) {
            await ServiceProvider.updateMany(
                {
                    isLocked: true,
                    lockType: "automatic"
                },
                {
                    $set: {
                        isLocked: false,
                        lockType: "none",
                        lockReason: null,
                        lockedAt: null,
                        lockedBy: null
                    }
                }
            );

            return;
        }

        // Find all overdue unpaid commissions.
        const overdueCommissions = await Commission.find({
            paymentStatus: "pending",
            dueDate: {
                $ne: null,
                $lte: new Date()
            }
        }).distinct("provider");

        const overdueProviderIds = overdueCommissions;

        // Automatically lock providers with overdue commissions.
        if (overdueProviderIds.length > 0) {
            await ServiceProvider.updateMany(
                {
                    _id: { $in: overdueProviderIds },
                    lockType: { $ne: "manual" }
                },
                {
                    $set: {
                        isLocked: true,
                        lockType: "automatic",
                        lockReason: "Your commission payment is overdue. Please settle your outstanding commission to restore account access.",
                        lockedAt: new Date(),
                        lockedBy: null
                    }
                }
            );
        }

        // Automatically unlock providers who have no overdue commissions.
        await ServiceProvider.updateMany(
            {
                isLocked: true,
                lockType: "automatic",
                _id: { $nin: overdueProviderIds }
            },
            {
                $set: {
                    isLocked: false,
                    lockType: "none",
                    lockReason: null,
                    lockedAt: null,
                    lockedBy: null
                }
            }
        );

    } catch (error) {
        console.error("Provider commission auto-lock error:", error);
    }
};

module.exports = {
    checkAndUpdateProviderLocks
};

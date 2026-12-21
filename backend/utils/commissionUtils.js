
const Commission = require("../models/Commission");
const AdminSettings = require("../models/AdminSettings");

const createBookingCommission = async (booking) => {
    try {
        if (!booking) {
            throw new Error("Booking details are required.");
        }

        if (booking.status !== "completed") {
            throw new Error("Commission can only be created for completed bookings.");
        }

        if (!booking.assignedProvider) {
            throw new Error("Booking does not have an assigned service provider.");
        }

        if (
            typeof booking.finalCost !== "number" ||
            !Number.isFinite(booking.finalCost) ||
            booking.finalCost <= 0
        ) {
            throw new Error("A valid final booking cost is required.");
        }

        // Existing commission rate
        const commissionRate = 10;

        const commissionAmount = Number(
            ((booking.finalCost * commissionRate) / 100).toFixed(2)
        );

        const providerAmount = Number(
            (booking.finalCost - commissionAmount).toFixed(2)
        );

        // Get admin auto-lock settings
        const settings = await AdminSettings.findOne({
            key: "global"
        });

        const gracePeriodDays = settings
            ? settings.commissionGracePeriodDays
            : 7;

        // Calculate commission payment due date
        const dueDate = new Date();
        dueDate.setDate(dueDate.getDate() + gracePeriodDays);

        const commission = await Commission.findOneAndUpdate(
            {
                booking: booking._id
            },
            {
                $setOnInsert: {
                    booking: booking._id,
                    provider: booking.assignedProvider,
                    bookingNumber: booking.bookingNumber,
                    customerName: booking.customer.name,
                    finalCost: booking.finalCost,
                    commissionRate,
                    commissionAmount,
                    providerAmount,
                    paymentStatus: "pending",
                    dueDate
                }
            },
            {
                new: true,
                upsert: true,
                runValidators: true,
                setDefaultsOnInsert: true
            }
        );

        return commission;

    } catch (error) {
        if (error.code === 11000) {
            return Commission.findOne({
                booking: booking._id
            });
        }

        throw error;
    }
};

module.exports = {
    createBookingCommission
};

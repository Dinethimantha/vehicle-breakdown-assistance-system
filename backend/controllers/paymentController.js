
const crypto = require("crypto");
const mongoose = require("mongoose");

const Booking = require("../models/Booking");
const Payment = require("../models/Payment");
const User = require("../models/User");

const generateMd5 = (value) => {
    return crypto
        .createHash("md5")
        .update(value)
        .digest("hex")
        .toUpperCase();
};

const generateCheckoutHash = (merchantId, orderId, amount, currency, secret) => {
    const formattedAmount = Number(amount).toFixed(2);
    const hashedSecret = generateMd5(secret);

    return generateMd5(
        merchantId +
        orderId +
        formattedAmount +
        currency +
        hashedSecret
    );
};

const verifyNotificationHash = (data, secret) => {
    const localHash = generateMd5(
        data.merchant_id +
        data.order_id +
        data.payhere_amount +
        data.payhere_currency +
        data.status_code +
        generateMd5(secret)
    );

    const receivedHash = String(data.md5sig || "").toUpperCase();

    if (!/^[A-F0-9]{32}$/.test(receivedHash)) {
        return false;
    }

    return crypto.timingSafeEqual(
        Buffer.from(localHash, "hex"),
        Buffer.from(receivedHash, "hex")
    );
};

// Initiate PayHere checkout
const initiatePayment = async (req, res) => {
    try {
        const { bookingId, address, city, country } = req.body;

        if (!mongoose.Types.ObjectId.isValid(bookingId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid booking ID."
            });
        }

        if (
            !address?.trim() ||
            !city?.trim() ||
            !country?.trim()
        ) {
            return res.status(400).json({
                success: false,
                message: "Address, city and country are required."
            });
        }

        const merchantId = process.env.PAYHERE_MERCHANT_ID;
        const merchantSecret = process.env.PAYHERE_MERCHANT_SECRET;

        if (!merchantId || !merchantSecret) {
            return res.status(500).json({
                success: false,
                message: "PayHere configuration is missing."
            });
        }

        const frontendUrl = process.env.FRONTEND_URL;
        const backendPublicUrl = process.env.BACKEND_PUBLIC_URL;

        if (!frontendUrl || !backendPublicUrl) {
            return res.status(500).json({
                success: false,
                message: "Frontend or public backend URL configuration is missing."
            });
        }

        const customerId = req.user._id || req.user.id;

        const [booking, customer] = await Promise.all([
            Booking.findOne({
                _id: bookingId,
                customerUser: customerId
            }),

            User.findById(customerId)
        ]);

        if (!booking) {
            return res.status(404).json({
                success: false,
                message: "Booking not found."
            });
        }

        if (!customer) {
            return res.status(404).json({
                success: false,
                message: "Customer account not found."
            });
        }

        if (booking.status !== "completed") {
            return res.status(400).json({
                success: false,
                message: "Payment is available only for completed bookings."
            });
        }

        if (booking.paymentStatus === "paid") {
            return res.status(400).json({
                success: false,
                message: "This booking has already been paid."
            });
        }

        if (
            typeof booking.finalCost !== "number" ||
            !Number.isFinite(booking.finalCost) ||
            booking.finalCost <= 0
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid booking payment amount."
            });
        }

        if (!customer.email || !customer.phone || !customer.name) {
            return res.status(400).json({
                success: false,
                message: "Your account must have a name, email and phone number to make a payment."
            });
        }

        const amount = Number(booking.finalCost.toFixed(2));
        const currency = "LKR";

        // Reuse an existing pending checkout.
        let payment = await Payment.findOne({
            booking: booking._id,
            customer: customerId,
            status: "pending"
        }).sort({ createdAt: -1 });

        if (payment && payment.amount !== amount) {
            payment.status = "failed";
            payment.statusMessage = "Booking payment amount changed.";
            await payment.save();
            payment = null;
        }

        if (!payment) {
            const orderId = `VA-${Date.now()}-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;

            payment = await Payment.create({
                booking: booking._id,
                customer: customerId,
                orderId,
                amount,
                currency,
                gateway: "payhere",
                status: "pending"
            });
        }

        const nameParts = customer.name.trim().split(/\s+/);
        const firstName = nameParts.shift() || "Customer";
        const lastName = nameParts.join(" ") || firstName;

        const formattedAmount = amount.toFixed(2);

        const checkoutHash = generateCheckoutHash(
            merchantId,
            payment.orderId,
            formattedAmount,
            currency,
            merchantSecret
        );

        const sandboxEnabled =
            String(process.env.PAYHERE_SANDBOX).toLowerCase() === "true";

        const checkoutUrl = sandboxEnabled
            ? "https://sandbox.payhere.lk/pay/checkout"
            : "https://www.payhere.lk/pay/checkout";

        const checkoutData = {
            merchant_id: merchantId,
            return_url: `${frontendUrl}/customer/bookings?payment=success`,
            cancel_url: `${frontendUrl}/customer/bookings?payment=cancelled`,
            notify_url: `${backendPublicUrl}/api/payments/notify`,

            order_id: payment.orderId,
            items: `Vehicle Assistance Booking ${booking.bookingNumber}`,
            currency,
            amount: formattedAmount,
            hash: checkoutHash,

            first_name: firstName,
            last_name: lastName,
            email: customer.email,
            phone: customer.phone,
            address: address.trim(),
            city: city.trim(),
            country: country.trim()
        };

        return res.status(200).json({
            success: true,
            message: "Payment checkout created successfully.",
            checkoutUrl,
            checkoutData
        });

    } catch (error) {
        console.error("Initiate payment error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to initiate payment.",
            error: error.message
        });
    }
};

// PayHere server notification
const handlePaymentNotification = async (req, res) => {
    try {
        const data = req.body;

        const merchantId = process.env.PAYHERE_MERCHANT_ID;
        const merchantSecret = process.env.PAYHERE_MERCHANT_SECRET;

        if (!merchantId || !merchantSecret) {
            return res.status(500).send("Payment configuration error.");
        }

        if (
            !data ||
            data.merchant_id !== merchantId ||
            !data.order_id ||
            !data.payhere_amount ||
            !data.payhere_currency ||
            data.status_code === undefined ||
            data.status_code === null ||
            !data.md5sig
        ) {
            return res.status(400).send("Invalid notification data.");
        }

        if (!verifyNotificationHash(data, merchantSecret)) {
            return res.status(400).send("Invalid payment signature.");
        }

        const payment = await Payment.findOne({
            orderId: data.order_id,
            gateway: "payhere"
        });

        if (!payment) {
            return res.status(404).send("Payment record not found.");
        }

        const receivedAmount = Number(data.payhere_amount);
        const expectedAmount = Number(payment.amount.toFixed(2));

        if (
            !Number.isFinite(receivedAmount) ||
            receivedAmount.toFixed(2) !== expectedAmount.toFixed(2) ||
            data.payhere_currency !== payment.currency
        ) {
            return res.status(400).send("Payment amount or currency mismatch.");
        }

        const statusCode = Number(data.status_code);

        if (![2, 0, -1, -2, -3].includes(statusCode)) {
            return res.status(400).send("Unknown payment status.");
        }

        // Ignore duplicate notifications.
        // A paid PayHere transaction must still be allowed to process
        // a later chargeback notification.
        if (
            payment.status !== "pending" &&
            !(payment.status === "paid" && statusCode === -3)
        ) {
            return res.status(200).send("Notification already processed.");
        }

        const booking = await Booking.findById(payment.booking);

        if (!booking) {
            return res.status(404).send("Booking not found.");
        }

        const now = new Date();

        payment.paymentId = data.payment_id || payment.paymentId || null;
        payment.paymentMethod = data.method || payment.paymentMethod || null;
        payment.statusCode = statusCode;
        payment.statusMessage = data.status_message || null;
        payment.notifiedAt = now;

        if (statusCode === 2) {
            // PayHere confirmed successful payment.
            payment.status = "paid";
            payment.paidAt = payment.paidAt || now;

            // Atomically update only an unpaid booking.
            // This prevents a PayHere callback from overwriting
            // a manual cash or bank transfer payment.
            const updatedBooking = await Booking.findOneAndUpdate(
                {
                    _id: booking._id,
                    paymentStatus: { $ne: "paid" }
                },
                {
                    $set: {
                        paymentStatus: "paid",
                        paymentMethod: "payhere",
                        paymentReference: data.payment_id || "",
                        paymentConfirmedBy: null,
                        paymentConfirmedAt: now,
                        paidAt: now
                    }
                },
                {
                    new: true
                }
            );

            if (!updatedBooking) {
                const latestBooking = await Booking.findById(booking._id);

                if (!latestBooking) {
                    return res.status(404).send("Booking not found.");
                }

                if (latestBooking.paymentStatus === "paid") {
                    payment.statusMessage =
                        "PayHere payment succeeded, but this booking was already paid using another payment attempt or method. The booking payment details were not overwritten.";
                }
            }

        } else if (statusCode === 0) {
            // Payment is still pending at PayHere.
            payment.status = "pending";

        } else if (statusCode === -1) {
            payment.status = "cancelled";

            // Do not overwrite an existing successful payment.
            await Booking.findOneAndUpdate(
                {
                    _id: booking._id,
                    paymentStatus: { $ne: "paid" }
                },
                {
                    $set: {
                        paymentStatus: "failed"
                    }
                }
            );

        } else if (statusCode === -2) {
            payment.status = "failed";

            // Do not overwrite an existing successful payment.
            await Booking.findOneAndUpdate(
                {
                    _id: booking._id,
                    paymentStatus: { $ne: "paid" }
                },
                {
                    $set: {
                        paymentStatus: "failed"
                    }
                }
            );

        } else if (statusCode === -3) {
            // PayHere chargeback.
            payment.status = "chargeback";

            // Only refund the booking status when its recorded
            // payment method is PayHere.
            // A manual cash/bank transfer payment must remain untouched.
            await Booking.findOneAndUpdate(
                {
                    _id: booking._id,
                    paymentStatus: "paid",
                    paymentMethod: "payhere"
                },
                {
                    $set: {
                        paymentStatus: "refunded"
                    }
                }
            );
        }

        await payment.save();

        return res.status(200).send("Payment notification processed.");

    } catch (error) {
        console.error("PayHere notification error:", error);

        return res.status(500).send("Payment notification processing failed.");
    }
};

module.exports = {
    initiatePayment,
    handlePaymentNotification
};

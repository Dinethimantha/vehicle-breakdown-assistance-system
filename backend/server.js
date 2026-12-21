
const express = require("express");
const cors = require("cors");
const http = require("http");
const jwt = require("jsonwebtoken");
const { Server } = require("socket.io");

require("dotenv").config();

const connectDB = require("./config/db");

const User = require("./models/User");
const Booking = require("./models/Booking");
const ServiceProvider = require("./models/ServiceProvider");

const { checkAndUpdateProviderLocks } = require("./utils/commissionAutoLock");

const authRoutes = require("./routes/authRoutes");
const userRoutes = require("./routes/userRoutes");
const adminRoutes = require("./routes/adminRoutes");
const providerRoutes = require("./routes/providerRoutes");
const bookingRoutes = require("./routes/bookingRoutes");
const reviewRoutes = require("./routes/reviewRoutes");
const commissionRoutes = require("./routes/commissionRoutes");
const notificationRoutes = require("./routes/notificationRoutes");
const paymentRoutes = require("./routes/paymentRoutes");
const commissionPaymentRoutes = require("./routes/commissionPaymentRoutes");

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
    cors: {
        origin: process.env.CLIENT_URL || "*",
        methods: ["GET", "POST"]
    }
});

app.set("io", io);

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

app.get("/", (req, res) => {
    res.status(200).json({
        success: true,
        message: "Vehicle Breakdown Assistance System API is running!"
    });
});

app.get("/api/health", (req, res) => {
    res.status(200).json({
        success: true,
        message: "Server is healthy",
        database: "Connected",
        timestamp: new Date()
    });
});

app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/providers", providerRoutes);
app.use("/api/bookings", bookingRoutes);
app.use("/api/reviews", reviewRoutes);
app.use("/api/commissions", commissionRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/commission-payments", commissionPaymentRoutes);

// Socket.IO Authentication
io.use(async (socket, next) => {
    try {
        const token = socket.handshake.auth?.token;

        if (!token) {
            return next(new Error("Authentication required."));
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        const user = await User.findById(decoded.id).select("-password");

        if (!user || user.role !== decoded.role) {
            return next(new Error("Invalid user authentication."));
        }

        if (
            user.accountStatus === "suspended" ||
            user.accountStatus === "rejected"
        ) {
            return next(new Error("Your account cannot access live tracking."));
        }

        if (
            user.role !== "customer" &&
            user.role !== "provider"
        ) {
            return next(new Error("Live tracking access is not permitted."));
        }

        if (user.role === "provider") {
            const provider = await ServiceProvider.findOne({
                user: user._id
            }).select("isLocked lockReason");

            if (provider?.isLocked) {
                return next(
                    new Error(
                        provider.lockReason ||
                        "Your provider account is locked."
                    )
                );
            }
        }

        if (
            user.role === "provider" &&
            (
                user.accountStatus !== "approved" ||
                user.verificationStatus !== "verified" ||
                user.isVerified !== true
            )
        ) {
            return next(new Error("Verified provider access required."));
        }

        socket.user = user;

        next();

    } catch (error) {
        console.error("Socket Authentication Error:", error.message);
        next(new Error("Invalid or expired authentication token."));
    }
});

// Authenticated Socket Connections
io.on("connection", (socket) => {
    console.log("Authenticated socket connected:", socket.id);

    socket.on("join-booking-tracking", async (data, callback) => {
        try {
            const respond = typeof callback === "function"
                ? callback
                : () => {};

            const bookingId = data?.bookingId;

            if (
                typeof bookingId !== "string" ||
                !/^[a-fA-F0-9]{24}$/.test(bookingId)
            ) {
                return respond({
                    success: false,
                    message: "Invalid booking ID."
                });
            }

            const booking = await Booking.findById(bookingId);

            if (!booking) {
                return respond({
                    success: false,
                    message: "Booking not found."
                });
            }

            if (
                !booking.customerUser ||
                booking.providerResponse !== "accepted" ||
                !["accepted", "on_the_way"].includes(booking.status)
            ) {
                return respond({
                    success: false,
                    message: "Live tracking is not available for this booking."
                });
            }

            let hasAccess = false;

            if (socket.user.role === "customer") {
                hasAccess =
                    booking.customerUser.toString() ===
                    socket.user._id.toString();
            }

            if (socket.user.role === "provider") {
                const provider = await ServiceProvider.findOne({
                    user: socket.user._id,
                    profileCompleted: true,
                    isLocked: false
                });

                hasAccess = Boolean(
                    provider &&
                    booking.assignedProvider &&
                    booking.assignedProvider.toString() ===
                    provider._id.toString()
                );
            }

            if (!hasAccess) {
                return respond({
                    success: false,
                    message: "You are not authorized to access this booking."
                });
            }

            const room = `booking:${booking._id}`;

            await socket.join(room);

            return respond({
                success: true,
                message: "Connected to booking live tracking.",
                bookingId: booking._id
            });

        } catch (error) {
            console.error("Booking Tracking Room Error:", error);

            const respond = typeof callback === "function"
                ? callback
                : () => {};

            return respond({
                success: false,
                message: "Unable to join live tracking."
            });
        }
    });

    socket.on("leave-booking-tracking", (data) => {
        const bookingId = data?.bookingId;

        if (
            typeof bookingId === "string" &&
            /^[a-fA-F0-9]{24}$/.test(bookingId)
        ) {
            socket.leave(`booking:${bookingId}`);
        }
    });

    socket.on("disconnect", () => {
        console.log("Socket disconnected:", socket.id);
    });
});

const PORT = process.env.PORT || 5000;

let commissionAutoLockInterval;

const startServer = async () => {
    try {
        await connectDB();

        // Run auto-lock check immediately after database connection.
        await checkAndUpdateProviderLocks();

        // Check overdue commissions every 60 seconds.
        commissionAutoLockInterval = setInterval(() => {
            checkAndUpdateProviderLocks();
        }, 60 * 1000);

        server.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`);
            console.log("Authenticated Socket.IO server is ready");
            console.log("Provider commission auto-lock scheduler is active");
        });

    } catch (error) {
        if (commissionAutoLockInterval) {
            clearInterval(commissionAutoLockInterval);
        }

        console.error("Server startup error:", error.message);
        process.exit(1);
    }
};

module.exports = { app, server, io };

startServer();

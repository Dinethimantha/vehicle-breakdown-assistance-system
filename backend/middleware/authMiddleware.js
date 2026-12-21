
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const ServiceProvider = require("../models/ServiceProvider");

const protect = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return res.status(401).json({
                success: false,
                message: "Not authorized. Please login first."
            });
        }

        const token = authHeader.split(" ")[1];

        if (!token) {
            return res.status(401).json({
                success: false,
                message: "Not authorized. Please login first."
            });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        const user = await User.findById(decoded.id).select("-password");

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "User account not found."
            });
        }

        if (
            user.role === "provider" &&
            user.accountStatus === "suspended"
        ) {
            return res.status(403).json({
                success: false,
                message: "Your account is suspended. Please contact the administrator."
            });
        }

        if (
            user.role === "provider" &&
            user.accountStatus === "rejected"
        ) {
            return res.status(403).json({
                success: false,
                message: "Your provider account has been rejected. Please contact the administrator."
            });
        }

        // Check whether the provider account is locked.
        if (user.role === "provider") {
            const provider = await ServiceProvider.findOne({
                user: user._id
            }).select("isLocked lockType lockReason");

            if (provider && provider.isLocked) {
                return res.status(403).json({
                    success: false,
                    accountLocked: true,
                    lockType: provider.lockType,
                    message: provider.lockReason ||
                        "Your provider account is locked. Please contact the administrator."
                });
            }
        }

        req.user = user;

        next();

    } catch (error) {
        if (
            error.name === "JsonWebTokenError" ||
            error.name === "TokenExpiredError"
        ) {
            return res.status(401).json({
                success: false,
                message: "Invalid or expired token."
            });
        }

        console.error("Authentication Error:", error);

        return res.status(500).json({
            success: false,
            message: "Authentication failed."
        });
    }
};

const requireVerifiedProvider = (req, res, next) => {
    try {
        if (!req.user || req.user.role !== "provider") {
            return res.status(403).json({
                success: false,
                message: "Provider access required."
            });
        }

        if (
            req.user.accountStatus !== "approved" ||
            req.user.verificationStatus !== "verified" ||
            req.user.isVerified !== true
        ) {
            return res.status(403).json({
                success: false,
                message: "Your provider account must be verified and approved to access this feature."
            });
        }

        next();

    } catch (error) {
        console.error("Provider Verification Middleware Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to verify provider access."
        });
    }
};

module.exports = {
    protect,
    requireVerifiedProvider
};

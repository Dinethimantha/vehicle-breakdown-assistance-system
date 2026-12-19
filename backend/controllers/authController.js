
const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const fs = require("fs");
const path = require("path");

const { notifyAdmins } = require("../utils/notificationUtils");
const {
    uploadDirectory
} = require("../middleware/providerVerificationUpload");

const generateToken = (user) => {
    return jwt.sign(
        {
            id: user._id,
            role: user.role
        },
        process.env.JWT_SECRET,
        {
            expiresIn: process.env.JWT_EXPIRES_IN || "7d"
        }
    );
};

const getPublicUser = (user) => ({
    id: user._id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    accountStatus: user.accountStatus,
    verificationStatus: user.verificationStatus,
    isVerified: user.isVerified,
    verificationRejectionReason:
        user.providerVerification?.rejectionReason || ""
});

const deleteUploadedFiles = (files) => {
    if (!files) return;

    Object.values(files).flat().forEach((file) => {
        const filePath = path.join(uploadDirectory, file.filename);

        if (fs.existsSync(filePath)) {
            try {
                fs.unlinkSync(filePath);
            } catch (error) {
                console.error("Uploaded File Cleanup Error:", error);
            }
        }
    });
};

// Service Provider Registration
const registerProvider = async (req, res) => {
    try {
        const {
            name,
            email,
            phone,
            password,
            nicNumber,
            drivingLicenceNumber,
            businessRegistrationNumber
        } = req.body;

        if (
            !name ||
            !email ||
            !phone ||
            !password ||
            !nicNumber ||
            !drivingLicenceNumber
        ) {
            deleteUploadedFiles(req.files);

            return res.status(400).json({
                success: false,
                message: "Please provide all required registration details."
            });
        }

        if (
            !req.files?.nicDocument?.[0] ||
            !req.files?.drivingLicenceDocument?.[0]
        ) {
            deleteUploadedFiles(req.files);

            return res.status(400).json({
                success: false,
                message: "NIC and Driving Licence documents are required."
            });
        }

        const normalizedName = name.trim();
        const normalizedEmail = email.trim().toLowerCase();
        const normalizedPhone = phone.trim();
        const normalizedNIC = nicNumber.trim().toUpperCase();
        const normalizedLicence = drivingLicenceNumber.trim().toUpperCase();

        const normalizedBusinessRegistration =
            businessRegistrationNumber?.trim().toUpperCase() || undefined;

        if (normalizedName.length < 2) {
            deleteUploadedFiles(req.files);

            return res.status(400).json({
                success: false,
                message: "Name must contain at least 2 characters."
            });
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
            deleteUploadedFiles(req.files);

            return res.status(400).json({
                success: false,
                message: "Please enter a valid email address."
            });
        }

        if (!/^[0-9+\-\s()]{7,20}$/.test(normalizedPhone)) {
            deleteUploadedFiles(req.files);

            return res.status(400).json({
                success: false,
                message: "Please enter a valid phone number."
            });
        }

        if (password.length < 8) {
            deleteUploadedFiles(req.files);

            return res.status(400).json({
                success: false,
                message: "Password must contain at least 8 characters."
            });
        }

        if (!/^(?:[0-9]{9}[VvXx]|[0-9]{12})$/.test(normalizedNIC)) {
            deleteUploadedFiles(req.files);

            return res.status(400).json({
                success: false,
                message: "Please enter a valid Sri Lankan NIC number."
            });
        }

        if (normalizedLicence.length < 5) {
            deleteUploadedFiles(req.files);

            return res.status(400).json({
                success: false,
                message: "Please enter a valid Driving Licence number."
            });
        }

        const existingUser = await User.findOne({
            email: normalizedEmail
        });

        if (existingUser) {
            deleteUploadedFiles(req.files);

            return res.status(409).json({
                success: false,
                message: "Email is already registered."
            });
        }

        const existingNIC = await User.findOne({
            role: "provider",
            "providerVerification.nicNumber": normalizedNIC
        });

        if (existingNIC) {
            deleteUploadedFiles(req.files);

            return res.status(409).json({
                success: false,
                message: "This NIC number is already registered."
            });
        }

        const existingLicence = await User.findOne({
            role: "provider",
            "providerVerification.drivingLicenceNumber": normalizedLicence
        });

        if (existingLicence) {
            deleteUploadedFiles(req.files);

            return res.status(409).json({
                success: false,
                message: "This Driving Licence number is already registered."
            });
        }

        if (normalizedBusinessRegistration) {
            const existingBusinessRegistration = await User.findOne({
                role: "provider",
                "providerVerification.businessRegistrationNumber":
                    normalizedBusinessRegistration
            });

            if (existingBusinessRegistration) {
                deleteUploadedFiles(req.files);

                return res.status(409).json({
                    success: false,
                    message: "This Business Registration number is already registered."
                });
            }
        }

        const hashedPassword = await bcrypt.hash(password, 12);

        const user = await User.create({
            name: normalizedName,
            email: normalizedEmail,
            phone: normalizedPhone,
            password: hashedPassword,
            role: "provider",
            accountStatus: "pending",
            verificationStatus: "pending",
            isVerified: false,

            providerVerification: {
                nicNumber: normalizedNIC,
                drivingLicenceNumber: normalizedLicence,
                businessRegistrationNumber: normalizedBusinessRegistration,

                documents: {
                    nicDocument: req.files.nicDocument[0].filename,

                    drivingLicenceDocument:
                        req.files.drivingLicenceDocument[0].filename,

                    businessRegistrationDocument:
                        req.files.businessRegistrationDocument?.[0]?.filename || null
                },

                status: "pending",
                rejectionReason: "",
                reviewedAt: null,
                reviewedBy: null
            }
        });

        await notifyAdmins({
            title: "New Provider Verification Request",
            message: `${user.name} has registered and submitted identity documents. Please review the application.`,
            type: "provider_registration"
        });

        return res.status(201).json({
            success: true,
            message: "Registration successful. Your documents are waiting for admin verification.",
            user: getPublicUser(user)
        });

    } catch (error) {
        deleteUploadedFiles(req.files);

        console.error("Provider Registration Error:", error);

        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "Email, NIC or Driving Licence number is already registered."
            });
        }

        return res.status(500).json({
            success: false,
            message: "Registration failed."
        });
    }
};

// Resubmit Provider Verification Documents
const resubmitProviderVerification = async (req, res) => {
    try {
        const user = await User.findById(req.user._id);

        if (!user || user.role !== "provider") {
            deleteUploadedFiles(req.files);

            return res.status(403).json({
                success: false,
                message: "Provider account required."
            });
        }

        if (user.verificationStatus !== "rejected") {
            deleteUploadedFiles(req.files);

            return res.status(400).json({
                success: false,
                message: "Only rejected verification applications can be resubmitted."
            });
        }

        if (
            !req.files?.nicDocument?.[0] ||
            !req.files?.drivingLicenceDocument?.[0]
        ) {
            deleteUploadedFiles(req.files);

            return res.status(400).json({
                success: false,
                message: "NIC and Driving Licence documents are required."
            });
        }

        const oldDocuments = {
            nicDocument: user.providerVerification?.documents?.nicDocument,
            drivingLicenceDocument:
                user.providerVerification?.documents?.drivingLicenceDocument,
            businessRegistrationDocument:
                user.providerVerification?.documents?.businessRegistrationDocument
        };

        const newDocuments = {
            nicDocument: req.files.nicDocument[0].filename,
            drivingLicenceDocument:
                req.files.drivingLicenceDocument[0].filename,
            businessRegistrationDocument:
                req.files.businessRegistrationDocument?.[0]?.filename ||
                oldDocuments.businessRegistrationDocument ||
                null
        };

        user.providerVerification.documents = newDocuments;

        user.verificationStatus = "pending";
        user.isVerified = false;

        user.providerVerification.status = "pending";
        user.providerVerification.rejectionReason = "";
        user.providerVerification.reviewedAt = null;
        user.providerVerification.reviewedBy = null;

        await user.save();

        // Remove replaced documents after successful database update.
        const retainedFiles = Object.values(newDocuments);

        Object.values(oldDocuments).forEach((filename) => {
            if (
                filename &&
                !retainedFiles.includes(filename) &&
                path.basename(filename) === filename
            ) {
                const oldPath = path.join(uploadDirectory, filename);

                if (fs.existsSync(oldPath)) {
                    try {
                        fs.unlinkSync(oldPath);
                    } catch (fileError) {
                        console.error("Old Document Cleanup Error:", fileError);
                    }
                }
            }
        });

        try {
            await notifyAdmins({
                title: "Provider Verification Resubmitted",
                message: `${user.name} has resubmitted identity documents for verification.`,
                type: "provider_verification"
            });
        } catch (notificationError) {
            console.error("Resubmission Notification Error:", notificationError);
        }

        return res.status(200).json({
            success: true,
            message: "Documents resubmitted successfully. Your application is waiting for admin verification.",
            user: getPublicUser(user)
        });

    } catch (error) {
        deleteUploadedFiles(req.files);

        console.error("Provider Verification Resubmission Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to resubmit verification documents."
        });
    }
};

// Customer Registration
const registerCustomer = async (req, res) => {
    try {
        const { name, email, phone, password, confirmPassword } = req.body;

        if (!name || !email || !phone || !password || !confirmPassword) {
            return res.status(400).json({
                success: false,
                message: "All fields are required."
            });
        }

        const normalizedName = name.trim();
        const normalizedEmail = email.trim().toLowerCase();
        const normalizedPhone = phone.trim();

        if (normalizedName.length < 2) {
            return res.status(400).json({
                success: false,
                message: "Name must contain at least 2 characters."
            });
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
            return res.status(400).json({
                success: false,
                message: "Please enter a valid email address."
            });
        }

        if (!/^[0-9+\-\s()]{7,20}$/.test(normalizedPhone)) {
            return res.status(400).json({
                success: false,
                message: "Please enter a valid phone number."
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                success: false,
                message: "Password must contain at least 8 characters."
            });
        }

        if (password !== confirmPassword) {
            return res.status(400).json({
                success: false,
                message: "Password and confirm password do not match."
            });
        }

        const existingUser = await User.findOne({
            email: normalizedEmail
        });

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "Email is already registered."
            });
        }

        const hashedPassword = await bcrypt.hash(password, 12);

        const customer = await User.create({
            name: normalizedName,
            email: normalizedEmail,
            phone: normalizedPhone,
            password: hashedPassword,
            role: "customer",
            accountStatus: "approved",
            isVerified: false
        });

        return res.status(201).json({
            success: true,
            message: "Customer registration successful. You can now login.",
            user: getPublicUser(customer)
        });

    } catch (error) {
        console.error("Customer Registration Error:", error);

        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "Email is already registered."
            });
        }

        return res.status(500).json({
            success: false,
            message: "Customer registration failed."
        });
    }
};

// User Login
const loginUser = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: "Email and password are required."
            });
        }

        const user = await User.findOne({
            email: email.trim().toLowerCase()
        });

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password."
            });
        }

        const isPasswordCorrect = await bcrypt.compare(
            password,
            user.password
        );

        if (!isPasswordCorrect) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password."
            });
        }

        if (
            user.accountStatus === "suspended" ||
            user.accountStatus === "rejected"
        ) {
            return res.status(403).json({
                success: false,
                message: `Your account is ${user.accountStatus}. Please contact the administrator.`
            });
        }

        if (user.role === "provider") {
            if (
                user.accountStatus !== "approved" &&
                user.accountStatus !== "pending"
            ) {
                return res.status(403).json({
                    success: false,
                    message: "Your provider account is not eligible to login. Please contact the administrator."
                });
            }
        }

        const token = generateToken(user);

        return res.status(200).json({
            success: true,
            message: "Login successful.",
            token,
            user: getPublicUser(user)
        });

    } catch (error) {
        console.error("Login Error:", error);

        return res.status(500).json({
            success: false,
            message: "Login failed."
        });
    }
};

// Get Logged-in User Profile
const getMyProfile = async (req, res) => {
    try {
        const user = await User.findById(req.user._id).select("-password");

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User account not found."
            });
        }

        return res.status(200).json({
            success: true,
            message: "Profile retrieved successfully.",
            user: getPublicUser(user)
        });

    } catch (error) {
        console.error("Get Profile Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to retrieve profile."
        });
    }
};

// Update Logged-in User Profile
const updateMyProfile = async (req, res) => {
    try {
        const { name, email, phone } = req.body;

        if (!name || !email || !phone) {
            return res.status(400).json({
                success: false,
                message: "Name, email and phone are required."
            });
        }

        const normalizedName = name.trim();
        const normalizedEmail = email.trim().toLowerCase();
        const normalizedPhone = phone.trim();

        if (normalizedName.length < 2) {
            return res.status(400).json({
                success: false,
                message: "Name must contain at least 2 characters."
            });
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
            return res.status(400).json({
                success: false,
                message: "Please enter a valid email address."
            });
        }

        if (!/^[0-9+\-\s()]{7,20}$/.test(normalizedPhone)) {
            return res.status(400).json({
                success: false,
                message: "Please enter a valid phone number."
            });
        }

        const existingUser = await User.findOne({
            email: normalizedEmail,
            _id: { $ne: req.user._id }
        });

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "This email address is already registered."
            });
        }

        const user = await User.findByIdAndUpdate(
            req.user._id,
            {
                $set: {
                    name: normalizedName,
                    email: normalizedEmail,
                    phone: normalizedPhone
                }
            },
            {
                new: true,
                runValidators: true
            }
        ).select("-password");

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User account not found."
            });
        }

        return res.status(200).json({
            success: true,
            message: "Profile updated successfully.",
            user: getPublicUser(user)
        });

    } catch (error) {
        console.error("Update Profile Error:", error);

        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "This email address is already registered."
            });
        }

        return res.status(500).json({
            success: false,
            message: "Failed to update profile."
        });
    }
};

// Change Logged-in User Password
const changePassword = async (req, res) => {
    try {
        const { currentPassword, newPassword, confirmPassword } = req.body;

        if (!currentPassword || !newPassword || !confirmPassword) {
            return res.status(400).json({
                success: false,
                message: "All password fields are required."
            });
        }

        if (newPassword.length < 8) {
            return res.status(400).json({
                success: false,
                message: "New password must contain at least 8 characters."
            });
        }

        if (newPassword !== confirmPassword) {
            return res.status(400).json({
                success: false,
                message: "New password and confirm password do not match."
            });
        }

        if (currentPassword === newPassword) {
            return res.status(400).json({
                success: false,
                message: "New password must be different from the current password."
            });
        }

        const user = await User.findById(req.user._id);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User account not found."
            });
        }

        const isPasswordCorrect = await bcrypt.compare(
            currentPassword,
            user.password
        );

        if (!isPasswordCorrect) {
            return res.status(401).json({
                success: false,
                message: "Current password is incorrect."
            });
        }

        user.password = await bcrypt.hash(newPassword, 12);
        await user.save();

        return res.status(200).json({
            success: true,
            message: "Password changed successfully. Please login again."
        });

    } catch (error) {
        console.error("Change Password Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to change password."
        });
    }
};

module.exports = {
    registerProvider,
    resubmitProviderVerification,
    registerCustomer,
    loginUser,
    getMyProfile,
    updateMyProfile,
    changePassword
};

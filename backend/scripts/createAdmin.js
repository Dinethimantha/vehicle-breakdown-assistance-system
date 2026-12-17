
require("dotenv").config();

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const connectDB = require("../config/db");
const User = require("../models/User");

const createAdmin = async () => {
    try {
        const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PHONE, ADMIN_PASSWORD } =
            process.env;

        if (!ADMIN_NAME || !ADMIN_EMAIL || !ADMIN_PHONE || !ADMIN_PASSWORD) {
            throw new Error("Please configure all ADMIN variables in .env");
        }

        if (ADMIN_PASSWORD.length < 12) {
            throw new Error("Admin password must contain at least 12 characters");
        }

        await connectDB();

        const existingAdmin = await User.findOne({ role: "admin" });

        if (existingAdmin) {
            console.log("An admin account already exists.");
            return;
        }

        const normalizedEmail = ADMIN_EMAIL.trim().toLowerCase();

        const existingUser = await User.findOne({
            email: normalizedEmail
        });

        if (existingUser) {
            throw new Error("This email is already registered to another account.");
        }

        const hashedPassword = await bcrypt.hash(ADMIN_PASSWORD, 12);

        const admin = await User.create({
            name: ADMIN_NAME.trim(),
            email: normalizedEmail,
            phone: ADMIN_PHONE.trim(),
            password: hashedPassword,
            role: "admin",
            accountStatus: "approved",
            isVerified: true
        });

        console.log("Admin account created successfully!");
        console.log(`Admin Email: ${admin.email}`);

    } catch (error) {
        console.error("Admin Creation Failed:", error.message);
        process.exitCode = 1;
    } finally {
        await mongoose.disconnect();
    }
};

createAdmin();


const express = require("express");

const router = express.Router();

const {
    registerProvider,
    registerCustomer,
    loginUser,
    getMyProfile,
    updateMyProfile,
    changePassword
} = require("../controllers/authController");

const { protect } = require("../middleware/authMiddleware");

// Registration Routes
router.post("/register", registerProvider);
router.post("/register/customer", registerCustomer);

// Login Route
router.post("/login", loginUser);

// Profile Routes
router.get("/me", protect, getMyProfile);
router.patch("/profile", protect, updateMyProfile);
router.patch("/change-password", protect, changePassword);

module.exports = router;

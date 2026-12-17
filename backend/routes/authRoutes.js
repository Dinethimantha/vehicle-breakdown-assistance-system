
const express = require("express");

const router = express.Router();

const {
    registerProvider,
    loginUser
} = require("../controllers/authController");

router.post("/register", registerProvider);
router.post("/login", loginUser);

module.exports = router;

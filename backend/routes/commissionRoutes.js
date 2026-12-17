
const express = require("express");
const router = express.Router();

const {
    getAllCommissions,
    getCommissionSummary,
    markCommissionAsPaid
} = require("../controllers/commissionController");

const { protect } = require("../middleware/authMiddleware");
const { authorize } = require("../middleware/roleMiddleware");

router.use(protect, authorize("admin"));

router.get("/summary", getCommissionSummary);
router.patch("/:id/paid", markCommissionAsPaid);
router.get("/", getAllCommissions);

module.exports = router;

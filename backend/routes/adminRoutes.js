
const express = require("express");
const router = express.Router();

const {
    getPendingProviders,
    getAllProviders,
    approveProvider,
    rejectProvider,
    activateProvider,
    deactivateProvider
} = require("../controllers/adminController");

const { protect } = require("../middleware/authMiddleware");
const { authorize } = require("../middleware/roleMiddleware");

router.use(protect, authorize("admin"));

router.get("/providers/pending", getPendingProviders);
router.get("/providers", getAllProviders);

router.patch("/providers/:id/approve", approveProvider);
router.patch("/providers/:id/reject", rejectProvider);

router.patch("/providers/:id/activate", activateProvider);
router.patch("/providers/:id/deactivate", deactivateProvider);

module.exports = router;

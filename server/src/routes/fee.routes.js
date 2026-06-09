const express = require("express");
const feeController = require("../controllers/fee.controller");
const { authenticate } = require("../middleware/auth.middleware");
const { requireRole } = require("../middleware/role.middleware");
const { ROLES } = require("../../../shared/constants/roles");

const router = express.Router();

router.use(authenticate);

// Structures
router.post("/structures", requireRole(ROLES.ADMIN), feeController.createFeeStructure);
router.get("/structures", feeController.listFeeStructures);

// Balances and Payments
router.get("/balances", feeController.getOutstandingBalance);
router.post("/payments", feeController.recordPayment);

module.exports = router;

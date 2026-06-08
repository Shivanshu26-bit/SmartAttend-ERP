const express = require("express");
const odLeaveController = require("../controllers/odleave.controller");
const { authenticate } = require("../middleware/auth.middleware");
const { requireStudent, requireFaculty, requireAdmin } = require("../middleware/role.middleware");
const {
  validateCreateODRequest,
  validateActionODRequest,
  validateAdminOverrideODRequest,
  validateODRequestId,
  validateODQuery,
} = require("../validators/odleave.validator");

const router = express.Router();

router.use(authenticate);

router.post("/", requireStudent, validateCreateODRequest, odLeaveController.submitRequest);
router.get("/", validateODQuery, odLeaveController.listRequests);
router.get("/:id", validateODRequestId, odLeaveController.getRequestById);
router.put("/:id/action", requireFaculty, validateODRequestId, validateActionODRequest, odLeaveController.actionRequest);
router.put("/:id/override", requireAdmin, validateODRequestId, validateAdminOverrideODRequest, odLeaveController.overrideRequest);

module.exports = router;

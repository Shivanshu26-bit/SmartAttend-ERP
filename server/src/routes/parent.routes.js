const express = require("express");
const parentController = require("../controllers/parent.controller");
const { authenticate } = require("../middleware/auth.middleware");
const { requireRole } = require("../middleware/role.middleware");
const { ROLES } = require("../../../shared/constants/roles");

const router = express.Router();

router.use(authenticate);
router.use(requireRole(ROLES.PARENT));

router.get("/children", parentController.getMyChildren);
router.get("/children/:studentId/dashboard", parentController.getChildDashboard);

module.exports = router;

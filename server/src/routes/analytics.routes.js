const express = require("express");
const { authenticate } = require("../middleware/auth.middleware");
const { requireAdmin } = require("../middleware/role.middleware");
const {
  getAdminDashboardStats,
  getAttendanceReports,
  getLowAttendanceAlerts,
  triggerLowAttendanceWarnings,
  getProxySummary
} = require("../controllers/analytics.controller");

const router = express.Router();

router.use(authenticate);
router.use(requireAdmin);

router.get("/dashboard-stats", getAdminDashboardStats);
router.get("/reports", getAttendanceReports);
router.get("/alerts", getLowAttendanceAlerts);
router.get("/proxy-summary", getProxySummary);
router.post("/trigger-warnings", triggerLowAttendanceWarnings);

module.exports = router;

const express = require("express");
const attendanceController = require("../controllers/attendance.controller");
const { authenticate } = require("../middleware/auth.middleware");
const {
  validateBody,
  validateParams,
  validateQuery,
} = require("../validators/base.validator");
const {
  createAttendanceRecordsSchema,
  listAttendanceQuerySchema,
  updateAttendanceRecordSchema,
  idParamSchema,
} = require("../validators/attendance.validator");

const router = express.Router();

router.use(authenticate);

router.get(
  "/records",
  validateQuery(listAttendanceQuerySchema),
  attendanceController.listAttendanceRecords,
);
router.post(
  "/records",
  validateBody(createAttendanceRecordsSchema),
  attendanceController.createAttendanceRecords,
);
router.get(
  "/records/:id",
  validateParams(idParamSchema),
  attendanceController.getAttendanceRecordById,
);
router.patch(
  "/records/:id",
  validateParams(idParamSchema),
  validateBody(updateAttendanceRecordSchema),
  attendanceController.updateAttendanceRecord,
);

module.exports = router;

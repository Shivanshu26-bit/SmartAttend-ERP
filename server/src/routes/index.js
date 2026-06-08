const express = require("express");
const authRoutes = require("./auth.routes");
const departmentRoutes = require("./department.routes");
const courseRoutes = require("./course.routes");
const facultyRoutes = require("./faculty.routes");
const studentRoutes = require("./student.routes");
const academicTermRoutes = require("./academicTerm.routes");
const enrollmentRoutes = require("./enrollment.routes");
const timetableRoutes = require("./timetable.routes");
const sessionRoutes = require("./session.routes");
const attendanceRoutes = require("./attendance.routes");
const gpsRoutes = require("./gps.routes");
const faceRoutes = require("./face.routes");
const livenessRoutes = require("./liveness.routes");
const userRoutes = require("./user.routes");
const analyticsRoutes = require("./analytics.routes");
const odLeaveRoutes = require("./odleave.routes");

const router = express.Router();

router.use("/auth", authRoutes);
router.use("/departments", departmentRoutes);
router.use("/courses", courseRoutes);
router.use("/faculties", facultyRoutes);
router.use("/students", studentRoutes);
router.use("/academic-terms", academicTermRoutes);
router.use("/enrollments", enrollmentRoutes);
router.use("/timetables", timetableRoutes);
router.use("/sessions", sessionRoutes);
router.use("/attendance", attendanceRoutes);
router.use("/gps", gpsRoutes);
router.use("/face", faceRoutes);
router.use("/liveness", livenessRoutes);
router.use("/users", userRoutes);
router.use("/analytics", analyticsRoutes);
router.use("/od-leaves", odLeaveRoutes);

module.exports = router;

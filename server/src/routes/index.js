const express = require("express");
const authRoutes = require("./auth.routes");
const departmentRoutes = require("./department.routes");
const courseRoutes = require("./course.routes");
const facultyRoutes = require("./faculty.routes");
const studentRoutes = require("./student.routes");

const router = express.Router();

router.use("/auth", authRoutes);
router.use("/departments", departmentRoutes);
router.use("/courses", courseRoutes);
router.use("/faculties", facultyRoutes);
router.use("/students", studentRoutes);

module.exports = router;

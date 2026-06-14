const express = require("express");
const { authenticate } = require("../middleware/auth.middleware");
const { requireAdmin } = require("../middleware/role.middleware");
const CourseAllocation = require("../models/CourseAllocation.model");
const ApiResponse = require("../utils/ApiResponse");

const router = express.Router();

router.use(authenticate);

// List all course allocations
router.get("/", async (req, res, next) => {
  try {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 100;
    const skip = (page - 1) * limit;

    const filter = { isDeleted: false };
    if (req.query.course) filter.course = req.query.course;
    if (req.query.faculty) filter.faculty = req.query.faculty;
    if (req.query.academicTerm) filter.academicTerm = req.query.academicTerm;
    if (req.query.section) filter.section = req.query.section.toUpperCase();

    if (req.user) {
      if (req.user.role === "STUDENT") {
        const Student = require("../models/Student.model");
        const studentProfile = await Student.findOne({ user: req.user._id, isDeleted: false });
        if (studentProfile) {
          const Course = require("../models/Course.model");
          const courses = await Course.find({ department: studentProfile.department, isDeleted: false });
          const courseIds = courses.map(c => c._id);
          filter.course = { $in: courseIds };
          filter.section = studentProfile.section.toUpperCase();
        } else {
          filter._id = null;
        }
      } else if (req.user.role === "FACULTY") {
        const Faculty = require("../models/Faculty.model");
        const facultyProfile = await Faculty.findOne({ user: req.user._id, isDeleted: false });
        if (facultyProfile) {
          filter.faculty = facultyProfile._id;
        } else {
          filter._id = null;
        }
      }
    }

    const items = await CourseAllocation.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate("course", "title code credits")
      .populate({
        path: "faculty",
        populate: { path: "user", select: "firstName lastName email" }
      })
      .populate("academicTerm", "name status");

    const total = await CourseAllocation.countDocuments(filter);

    ApiResponse.paginated(
      res,
      items,
      {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      },
      "Course allocations retrieved successfully."
    );
  } catch (error) {
    next(error);
  }
});

// Get a single allocation
router.get("/:id", async (req, res, next) => {
  try {
    const allocation = await CourseAllocation.findOne({ _id: req.params.id, isDeleted: false })
      .populate("course")
      .populate("faculty")
      .populate("academicTerm");

    if (!allocation) {
      return res.status(404).json({ success: false, message: "Course allocation not found" });
    }

    ApiResponse.ok(res, allocation, "Course allocation retrieved successfully.");
  } catch (error) {
    next(error);
  }
});

// Create a new allocation (Admin only)
router.post("/", requireAdmin, async (req, res, next) => {
  try {
    const { course, faculty, academicTerm, section } = req.body;
    if (!course || !faculty || !academicTerm || !section) {
      return res.status(400).json({ success: false, message: "Missing required fields" });
    }

    // Check if allocation already exists
    const existing = await CourseAllocation.findOne({
      course,
      academicTerm,
      section: section.toUpperCase(),
      isDeleted: false
    });

    if (existing) {
      return res.status(400).json({
        success: false,
        message: "This course and section is already allocated for this term"
      });
    }

    const allocation = await CourseAllocation.create({
      course,
      faculty,
      academicTerm,
      section: section.toUpperCase()
    });

    ApiResponse.created(res, allocation, "Course allocation created successfully.");
  } catch (error) {
    next(error);
  }
});

// Update allocation (Admin only)
router.put("/:id", requireAdmin, async (req, res, next) => {
  try {
    const { faculty, section } = req.body;
    const allocation = await CourseAllocation.findOne({ _id: req.params.id, isDeleted: false });
    if (!allocation) {
      return res.status(404).json({ success: false, message: "Course allocation not found" });
    }

    if (faculty) allocation.faculty = faculty;
    if (section) allocation.section = section.toUpperCase();

    await allocation.save();
    ApiResponse.ok(res, allocation, "Course allocation updated successfully.");
  } catch (error) {
    next(error);
  }
});

// Delete allocation (Admin only)
router.delete("/:id", requireAdmin, async (req, res, next) => {
  try {
    const allocation = await CourseAllocation.findOne({ _id: req.params.id, isDeleted: false });
    if (!allocation) {
      return res.status(404).json({ success: false, message: "Course allocation not found" });
    }

    allocation.isDeleted = true;
    await allocation.save();
    ApiResponse.ok(res, null, "Course allocation deleted successfully.");
  } catch (error) {
    next(error);
  }
});

module.exports = router;

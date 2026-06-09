const express = require("express");
const { authenticate } = require("../middleware/auth.middleware");
const Gradebook = require("../models/Gradebook.model");
const ApiResponse = require("../utils/ApiResponse");

const router = express.Router();

router.use(authenticate);

router.get("/transcript", async (req, res, next) => {
  try {
    let studentId = req.user.studentProfile;
    if (req.user.role === "ADMIN" && req.query.student) {
      studentId = req.query.student;
    }

    if (!studentId) {
      return res.status(400).json({ success: false, message: "Student profile identifier is required" });
    }

    const grades = await Gradebook.find({ student: studentId, isDeleted: false })
      .populate("course", "title name code credits")
      .populate("academicTerm", "name code academicYear");

    const termsMap = {};
    grades.forEach((grade) => {
      if (!grade.academicTerm || !grade.course) return;
      const termId = grade.academicTerm._id.toString();
      if (!termsMap[termId]) {
        termsMap[termId] = {
          termInfo: grade.academicTerm,
          courses: [],
          totalEarnedPoints: 0,
          totalCredits: 0,
        };
      }

      const credits = Number(grade.course.credits) || 3;
      const gradePoints = Number(grade.gradePoints) || 0;

      termsMap[termId].courses.push({
        courseCode: grade.course.code,
        courseTitle: grade.course.title || grade.course.name || "",
        credits,
        grade: grade.grade,
        gradePoints,
        midTermMarks: grade.midTermMarks,
        assignmentMarks: grade.assignmentMarks,
        endTermMarks: grade.endTermMarks,
        totalMarks: grade.totalMarks,
      });

      termsMap[termId].totalEarnedPoints += gradePoints * credits;
      termsMap[termId].totalCredits += credits;
    });

    const terms = Object.values(termsMap).map((term) => {
      const sgpa = term.totalCredits > 0 ? (term.totalEarnedPoints / term.totalCredits).toFixed(2) : "0.00";
      return {
        ...term,
        sgpa: Number(sgpa),
      };
    });

    let overallEarnedPoints = 0;
    let overallCredits = 0;
    terms.forEach((term) => {
      overallEarnedPoints += term.totalEarnedPoints;
      overallCredits += term.totalCredits;
    });

    const cgpa = overallCredits > 0 ? (overallEarnedPoints / overallCredits).toFixed(2) : "0.00";

    ApiResponse.ok(res, {
      terms,
      cgpa: Number(cgpa),
      totalCredits: overallCredits,
    }, "Academic transcript generated successfully.");
  } catch (error) {
    next(error);
  }
});

// List/Query grades
router.get("/", async (req, res, next) => {
  try {
    const filter = { isDeleted: false };

    // Role-based logic
    if (req.user.role === "STUDENT") {
      // Students can only see their own grades
      if (!req.user.studentProfile) {
        return res.status(400).json({ success: false, message: "No student profile linked" });
      }
      filter.student = req.user.studentProfile;
    } else {
      // Faculty / Admin can filter
      if (req.query.student) filter.student = req.query.student;
      if (req.query.course) filter.course = req.query.course;
      if (req.query.academicTerm) filter.academicTerm = req.query.academicTerm;
    }

    const items = await Gradebook.find(filter)
      .populate({
        path: "student",
        populate: { path: "user", select: "firstName lastName email" }
      })
      .populate("course", "name code credits")
      .populate("academicTerm", "name status");

    ApiResponse.ok(res, items, "Grades loaded successfully.");
  } catch (error) {
    next(error);
  }
});

// Save or Update grade (Faculty or Admin only)
router.post("/", async (req, res, next) => {
  try {
    if (req.user.role !== "FACULTY" && req.user.role !== "ADMIN") {
      return res.status(403).json({ success: false, message: "Forbidden" });
    }

    const { student, course, academicTerm, midTermMarks, assignmentMarks, endTermMarks } = req.body;

    if (!student || !course || !academicTerm) {
      return res.status(400).json({ success: false, message: "Missing student, course, or term" });
    }

    // Upsert logic
    let entry = await Gradebook.findOne({ student, course, academicTerm, isDeleted: false });

    if (entry) {
      if (midTermMarks !== undefined) entry.midTermMarks = Number(midTermMarks);
      if (assignmentMarks !== undefined) entry.assignmentMarks = Number(assignmentMarks);
      if (endTermMarks !== undefined) entry.endTermMarks = Number(endTermMarks);
      entry.enteredBy = req.user._id;
      await entry.save();
    } else {
      entry = new Gradebook({
        student,
        course,
        academicTerm,
        midTermMarks: Number(midTermMarks || 0),
        assignmentMarks: Number(assignmentMarks || 0),
        endTermMarks: Number(endTermMarks || 0),
        enteredBy: req.user._id
      });
      await entry.save();
    }

    // Populate and return
    const populated = await Gradebook.findById(entry._id)
      .populate({
        path: "student",
        populate: { path: "user", select: "firstName lastName email" }
      })
      .populate("course");

    ApiResponse.ok(res, populated, "Marks recorded successfully.");
  } catch (error) {
    next(error);
  }
});

// Bulk entry (Faculty or Admin only)
router.post("/bulk", async (req, res, next) => {
  try {
    if (req.user.role !== "FACULTY" && req.user.role !== "ADMIN") {
      return res.status(403).json({ success: false, message: "Forbidden" });
    }

    const { course, academicTerm, marksList } = req.body;

    if (!course || !academicTerm || !Array.isArray(marksList)) {
      return res.status(400).json({ success: false, message: "Missing parameters or invalid marks list" });
    }

    const saved = [];
    for (const item of marksList) {
      const { student, midTermMarks, assignmentMarks, endTermMarks } = item;
      if (!student) continue;

      let entry = await Gradebook.findOne({ student, course, academicTerm, isDeleted: false });

      if (entry) {
        if (midTermMarks !== undefined) entry.midTermMarks = Number(midTermMarks);
        if (assignmentMarks !== undefined) entry.assignmentMarks = Number(assignmentMarks);
        if (endTermMarks !== undefined) entry.endTermMarks = Number(endTermMarks);
        entry.enteredBy = req.user._id;
        await entry.save();
      } else {
        entry = new Gradebook({
          student,
          course,
          academicTerm,
          midTermMarks: Number(midTermMarks || 0),
          assignmentMarks: Number(assignmentMarks || 0),
          endTermMarks: Number(endTermMarks || 0),
          enteredBy: req.user._id
        });
        await entry.save();
      }
      saved.push(entry);
    }

    ApiResponse.ok(res, saved, `Successfully updated ${saved.length} student grades.`);
  } catch (error) {
    next(error);
  }
});

module.exports = router;

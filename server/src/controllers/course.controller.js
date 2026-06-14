const courseService = require("../services/course.service");
const ApiResponse = require("../utils/ApiResponse");
const { logEvent } = require("../services/audit.service");

const listCourses = async (req, res, next) => {
  try {
    const query = { ...req.query };

    if (req.user) {
      if (req.user.role === "STUDENT") {
        const Student = require("../models/Student.model");
        
        const studentProfile = await Student.findOne({ user: req.user._id, isDeleted: false });
        if (studentProfile) {
          query.department = studentProfile.department;
          query.semester = studentProfile.currentSemester;
        } else {
          query._ids = [];
        }
      } else if (req.user.role === "FACULTY") {
        const Faculty = require("../models/Faculty.model");
        const CourseAllocation = require("../models/CourseAllocation.model");
        
        const facultyProfile = await Faculty.findOne({ user: req.user._id, isDeleted: false });
        if (facultyProfile) {
          const allocations = await CourseAllocation.find({ faculty: facultyProfile._id });
          const courseIds = allocations.map((a) => a.course);
          query._ids = courseIds;
        } else {
          query._ids = [];
        }
      }
    }

    const result = await courseService.listCourses(query);
    ApiResponse.paginated(
      res,
      result.items,
      result.pagination,
      "Courses loaded successfully",
    );
  } catch (error) {
    next(error);
  }
};

const createCourse = async (req, res, next) => {
  try {
    const course = await courseService.createCourse(req.body);
    await logEvent({
      req,
      action: "course.create",
      entityType: "Course",
      entityId: course._id,
      message: `Course created: ${course.name} (${course.code})`,
    });
    ApiResponse.created(res, course, "Course created successfully");
  } catch (error) {
    next(error);
  }
};

const getCourseById = async (req, res, next) => {
  try {
    const course = await courseService.getCourseById(req.params.id);
    if (req.user && req.user.role === "STUDENT") {
      const Student = require("../models/Student.model");
      const studentProfile = await Student.findOne({ user: req.user._id, isDeleted: false });
      if (studentProfile && (course.department.toString() !== studentProfile.department.toString() || course.semester !== studentProfile.currentSemester)) {
        const ApiError = require("../utils/ApiError");
        throw ApiError.forbidden("You do not have access to this course");
      }
    }
    ApiResponse.ok(res, course, "Course loaded successfully");
  } catch (error) {
    next(error);
  }
};

const updateCourse = async (req, res, next) => {
  try {
    const course = await courseService.updateCourse(req.params.id, req.body);
    await logEvent({
      req,
      action: "course.update",
      entityType: "Course",
      entityId: course._id,
      message: `Course updated: ${course.name} (${course.code})`,
    });
    ApiResponse.ok(res, course, "Course updated successfully");
  } catch (error) {
    next(error);
  }
};

const deleteCourse = async (req, res, next) => {
  try {
    await courseService.deleteCourse(req.params.id);
    await logEvent({
      req,
      action: "course.delete",
      entityType: "Course",
      entityId: req.params.id,
      message: "Course deleted",
    });
    ApiResponse.noContent(res);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  listCourses,
  createCourse,
  getCourseById,
  updateCourse,
  deleteCourse,
};

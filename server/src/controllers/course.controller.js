const courseService = require("../services/course.service");
const ApiResponse = require("../utils/ApiResponse");

const listCourses = async (req, res, next) => {
  try {
    const result = await courseService.listCourses(req.query);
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
    ApiResponse.created(res, course, "Course created successfully");
  } catch (error) {
    next(error);
  }
};

const getCourseById = async (req, res, next) => {
  try {
    const course = await courseService.getCourseById(req.params.id);
    ApiResponse.ok(res, course, "Course loaded successfully");
  } catch (error) {
    next(error);
  }
};

const updateCourse = async (req, res, next) => {
  try {
    const course = await courseService.updateCourse(req.params.id, req.body);
    ApiResponse.ok(res, course, "Course updated successfully");
  } catch (error) {
    next(error);
  }
};

const deleteCourse = async (req, res, next) => {
  try {
    await courseService.deleteCourse(req.params.id);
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

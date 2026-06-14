const studentService = require("../services/student.service");
const ApiResponse = require("../utils/ApiResponse");

const listStudents = async (req, res, next) => {
  try {
    const query = { ...req.query };
    if (req.user && req.user.role === "STUDENT") {
      query.user = req.user._id;
    }
    const result = await studentService.listStudents(query);
    ApiResponse.paginated(
      res,
      result.items,
      result.pagination,
      "Students loaded successfully",
    );
  } catch (error) {
    next(error);
  }
};

const createStudent = async (req, res, next) => {
  try {
    const student = await studentService.createStudent(req.body);
    ApiResponse.created(res, student, "Student created successfully");
  } catch (error) {
    next(error);
  }
};

const getStudentById = async (req, res, next) => {
  try {
    const student = await studentService.getStudentById(req.params.id);
    if (req.user && req.user.role === "STUDENT") {
      if (student.user.toString() !== req.user._id.toString()) {
        const ApiError = require("../utils/ApiError");
        throw ApiError.forbidden("You do not have access to view this student profile");
      }
    }
    ApiResponse.ok(res, student, "Student loaded successfully");
  } catch (error) {
    next(error);
  }
};

const updateStudent = async (req, res, next) => {
  try {
    const student = await studentService.updateStudent(req.params.id, req.body);
    ApiResponse.ok(res, student, "Student updated successfully");
  } catch (error) {
    next(error);
  }
};

const deleteStudent = async (req, res, next) => {
  try {
    await studentService.deleteStudent(req.params.id);
    ApiResponse.noContent(res);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  listStudents,
  createStudent,
  getStudentById,
  updateStudent,
  deleteStudent,
};

const enrollmentService = require("../services/enrollment.service");
const ApiResponse = require("../utils/ApiResponse");

const listEnrollments = async (req, res, next) => {
  try {
    const result = await enrollmentService.listEnrollments(req.query);
    ApiResponse.paginated(
      res,
      result.items,
      result.pagination,
      "Enrollments loaded successfully",
    );
  } catch (error) {
    next(error);
  }
};

const createEnrollment = async (req, res, next) => {
  try {
    const enrollment = await enrollmentService.createEnrollment(req.body);
    ApiResponse.created(res, enrollment, "Enrollment created successfully");
  } catch (error) {
    next(error);
  }
};

const getEnrollmentById = async (req, res, next) => {
  try {
    const enrollment = await enrollmentService.getEnrollmentById(req.params.id);
    ApiResponse.ok(res, enrollment, "Enrollment loaded successfully");
  } catch (error) {
    next(error);
  }
};

const updateEnrollment = async (req, res, next) => {
  try {
    const enrollment = await enrollmentService.updateEnrollment(
      req.params.id,
      req.body,
    );
    ApiResponse.ok(res, enrollment, "Enrollment updated successfully");
  } catch (error) {
    next(error);
  }
};

const deleteEnrollment = async (req, res, next) => {
  try {
    await enrollmentService.deleteEnrollment(req.params.id);
    ApiResponse.noContent(res);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  listEnrollments,
  createEnrollment,
  getEnrollmentById,
  updateEnrollment,
  deleteEnrollment,
};

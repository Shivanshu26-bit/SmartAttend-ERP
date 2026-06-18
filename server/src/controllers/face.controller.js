const faceService = require("../services/faceRecognition.service");
const ApiResponse = require("../utils/ApiResponse");
const ApiError = require("../utils/ApiError");

const listFaceProfiles = async (req, res, next) => {
  try {
    const result = await faceService.listFaceProfiles(req.query);
    ApiResponse.paginated(
      res,
      result.items,
      result.pagination,
      "Face profiles loaded successfully",
    );
  } catch (error) {
    next(error);
  }
};

const createFaceProfile = async (req, res, next) => {
  try {
    const profile = await faceService.createFaceProfile(req.body);
    ApiResponse.created(res, profile, "Face profile created successfully");
  } catch (error) {
    next(error);
  }
};

const getFaceProfileById = async (req, res, next) => {
  try {
    const profile = await faceService.getFaceProfileById(req.params.id);
    ApiResponse.ok(res, profile, "Face profile loaded successfully");
  } catch (error) {
    next(error);
  }
};

const createFaceEnrollment = async (req, res, next) => {
  try {
    if (req.user && req.user.role === "STUDENT") {
      if (req.user.studentProfile) {
        req.body.studentId = req.user.studentProfile.toString();
      } else {
        throw ApiError.forbidden("No student profile linked to this user account");
      }
    }
    const enrollment = await faceService.createFaceEnrollment(
      req.body,
      req.user?.id,
    );
    ApiResponse.created(
      res,
      enrollment,
      "Face enrollment created successfully",
    );
  } catch (error) {
    next(error);
  }
};

const getFaceEnrollmentById = async (req, res, next) => {
  try {
    const enrollment = await faceService.getFaceEnrollmentById(req.params.id);
    ApiResponse.ok(res, enrollment, "Face enrollment loaded successfully");
  } catch (error) {
    next(error);
  }
};

const matchFace = async (req, res, next) => {
  try {
    if (req.user && req.user.role === "STUDENT") {
      if (req.user.studentProfile) {
        req.body.studentId = req.user.studentProfile.toString();
      } else {
        throw ApiError.forbidden("No student profile linked to this user account");
      }
    }
    const result = await faceService.matchFaceDescriptor(req.body);
    ApiResponse.ok(res, result, "Face match completed successfully");
  } catch (error) {
    next(error);
  }
};

const validateAttendance = async (req, res, next) => {
  try {
    if (req.user && req.user.role === "STUDENT") {
      if (req.user.studentProfile) {
        req.body.studentId = req.user.studentProfile.toString();
      } else {
        throw ApiError.forbidden("No student profile linked to this user account");
      }
    }
    const result = await faceService.validateAttendance(req.body);
    ApiResponse.ok(res, result, "Attendance validation completed successfully");
  } catch (error) {
    next(error);
  }
};

module.exports = {
  listFaceProfiles,
  createFaceProfile,
  getFaceProfileById,
  createFaceEnrollment,
  getFaceEnrollmentById,
  matchFace,
  validateAttendance,
};

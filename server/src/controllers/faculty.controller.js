const facultyService = require("../services/faculty.service");
const ApiResponse = require("../utils/ApiResponse");

const listFaculties = async (req, res, next) => {
  try {
    const result = await facultyService.listFaculties(req.query);
    ApiResponse.paginated(
      res,
      result.items,
      result.pagination,
      "Faculties loaded successfully",
    );
  } catch (error) {
    next(error);
  }
};

const createFaculty = async (req, res, next) => {
  try {
    const faculty = await facultyService.createFaculty(req.body);
    ApiResponse.created(res, faculty, "Faculty created successfully");
  } catch (error) {
    next(error);
  }
};

const getFacultyById = async (req, res, next) => {
  try {
    const faculty = await facultyService.getFacultyById(req.params.id);
    ApiResponse.ok(res, faculty, "Faculty loaded successfully");
  } catch (error) {
    next(error);
  }
};

const updateFaculty = async (req, res, next) => {
  try {
    const faculty = await facultyService.updateFaculty(req.params.id, req.body);
    ApiResponse.ok(res, faculty, "Faculty updated successfully");
  } catch (error) {
    next(error);
  }
};

const deleteFaculty = async (req, res, next) => {
  try {
    await facultyService.deleteFaculty(req.params.id);
    ApiResponse.noContent(res);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  listFaculties,
  createFaculty,
  getFacultyById,
  updateFaculty,
  deleteFaculty,
};

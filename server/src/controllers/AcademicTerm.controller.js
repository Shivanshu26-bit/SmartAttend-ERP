const academicTermService = require("../services/academicTerm.service");
const ApiResponse = require("../utils/ApiResponse");

const listAcademicTerms = async (req, res, next) => {
  try {
    const result = await academicTermService.listAcademicTerms(req.query);
    ApiResponse.paginated(
      res,
      result.items,
      result.pagination,
      "Academic terms loaded successfully",
    );
  } catch (error) {
    next(error);
  }
};

const createAcademicTerm = async (req, res, next) => {
  try {
    const academicTerm = await academicTermService.createAcademicTerm(req.body);
    ApiResponse.created(
      res,
      academicTerm,
      "Academic term created successfully",
    );
  } catch (error) {
    next(error);
  }
};

const getAcademicTermById = async (req, res, next) => {
  try {
    const academicTerm = await academicTermService.getAcademicTermById(
      req.params.id,
    );
    ApiResponse.ok(res, academicTerm, "Academic term loaded successfully");
  } catch (error) {
    next(error);
  }
};

const updateAcademicTerm = async (req, res, next) => {
  try {
    const academicTerm = await academicTermService.updateAcademicTerm(
      req.params.id,
      req.body,
    );
    ApiResponse.ok(res, academicTerm, "Academic term updated successfully");
  } catch (error) {
    next(error);
  }
};

const deleteAcademicTerm = async (req, res, next) => {
  try {
    await academicTermService.deleteAcademicTerm(req.params.id);
    ApiResponse.noContent(res);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  listAcademicTerms,
  createAcademicTerm,
  getAcademicTermById,
  updateAcademicTerm,
  deleteAcademicTerm,
};

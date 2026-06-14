const departmentService = require("../services/department.service");
const ApiResponse = require("../utils/ApiResponse");

const listDepartments = async (req, res, next) => {
  try {
    const query = { ...req.query };
    if (req.user && req.user.role === "STUDENT") {
      const Student = require("../models/Student.model");
      const studentProfile = await Student.findOne({ user: req.user._id, isDeleted: false });
      if (studentProfile) {
        query._id = studentProfile.department;
      } else {
        query._id = "000000000000000000000000";
      }
    }
    const result = await departmentService.listDepartments(query);
    ApiResponse.paginated(
      res,
      result.items,
      result.pagination,
      "Departments loaded successfully",
    );
  } catch (error) {
    next(error);
  }
};

const createDepartment = async (req, res, next) => {
  try {
    const department = await departmentService.createDepartment(req.body);
    ApiResponse.created(res, department, "Department created successfully");
  } catch (error) {
    next(error);
  }
};

const getDepartmentById = async (req, res, next) => {
  try {
    if (req.user && req.user.role === "STUDENT") {
      const Student = require("../models/Student.model");
      const studentProfile = await Student.findOne({ user: req.user._id, isDeleted: false });
      if (studentProfile && studentProfile.department.toString() !== req.params.id) {
        const ApiError = require("../utils/ApiError");
        throw ApiError.forbidden("You do not have access to this department");
      }
    }
    const department = await departmentService.getDepartmentById(req.params.id);
    ApiResponse.ok(res, department, "Department loaded successfully");
  } catch (error) {
    next(error);
  }
};

const updateDepartment = async (req, res, next) => {
  try {
    const department = await departmentService.updateDepartment(
      req.params.id,
      req.body,
    );
    ApiResponse.ok(res, department, "Department updated successfully");
  } catch (error) {
    next(error);
  }
};

const deleteDepartment = async (req, res, next) => {
  try {
    await departmentService.deleteDepartment(req.params.id);
    ApiResponse.noContent(res);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  listDepartments,
  createDepartment,
  getDepartmentById,
  updateDepartment,
  deleteDepartment,
};

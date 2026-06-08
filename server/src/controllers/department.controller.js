const departmentService = require("../services/department.service");
const ApiResponse = require("../utils/ApiResponse");

const listDepartments = async (req, res, next) => {
  try {
    const result = await departmentService.listDepartments(req.query);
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

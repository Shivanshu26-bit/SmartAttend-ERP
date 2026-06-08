const express = require("express");
const departmentController = require("../controllers/department.controller");
const { authenticate } = require("../middleware/auth.middleware");
const {
  validateBody,
  validateParams,
  validateQuery,
} = require("../validators/base.validator");
const {
  createDepartmentSchema,
  updateDepartmentSchema,
  listDepartmentQuerySchema,
  idParamSchema,
} = require("../validators/department.validator");

const router = express.Router();

router.use(authenticate);

router.get(
  "/",
  validateQuery(listDepartmentQuerySchema),
  departmentController.listDepartments,
);
router.post(
  "/",
  validateBody(createDepartmentSchema),
  departmentController.createDepartment,
);
router.get(
  "/:id",
  validateParams(idParamSchema),
  departmentController.getDepartmentById,
);
router.put(
  "/:id",
  validateParams(idParamSchema),
  validateBody(updateDepartmentSchema),
  departmentController.updateDepartment,
);
router.delete(
  "/:id",
  validateParams(idParamSchema),
  departmentController.deleteDepartment,
);

module.exports = router;

const express = require("express");
const studentController = require("../controllers/student.controller");
const { authenticate } = require("../middleware/auth.middleware");
const {
  validateBody,
  validateParams,
  validateQuery,
} = require("../validators/base.validator");
const {
  createStudentSchema,
  updateStudentSchema,
  listStudentQuerySchema,
  idParamSchema,
} = require("../validators/student.validator");

const router = express.Router();

router.use(authenticate);

router.get(
  "/",
  validateQuery(listStudentQuerySchema),
  studentController.listStudents,
);
router.post(
  "/",
  validateBody(createStudentSchema),
  studentController.createStudent,
);
router.get(
  "/:id",
  validateParams(idParamSchema),
  studentController.getStudentById,
);
router.put(
  "/:id",
  validateParams(idParamSchema),
  validateBody(updateStudentSchema),
  studentController.updateStudent,
);
router.delete(
  "/:id",
  validateParams(idParamSchema),
  studentController.deleteStudent,
);

module.exports = router;

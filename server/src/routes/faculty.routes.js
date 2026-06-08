const express = require("express");
const facultyController = require("../controllers/faculty.controller");
const { authenticate } = require("../middleware/auth.middleware");
const {
  validateBody,
  validateParams,
  validateQuery,
} = require("../validators/base.validator");
const {
  createFacultySchema,
  updateFacultySchema,
  listFacultyQuerySchema,
  idParamSchema,
} = require("../validators/faculty.validator");

const router = express.Router();

router.use(authenticate);

router.get(
  "/",
  validateQuery(listFacultyQuerySchema),
  facultyController.listFaculties,
);
router.post(
  "/",
  validateBody(createFacultySchema),
  facultyController.createFaculty,
);
router.get(
  "/:id",
  validateParams(idParamSchema),
  facultyController.getFacultyById,
);
router.put(
  "/:id",
  validateParams(idParamSchema),
  validateBody(updateFacultySchema),
  facultyController.updateFaculty,
);
router.delete(
  "/:id",
  validateParams(idParamSchema),
  facultyController.deleteFaculty,
);

module.exports = router;

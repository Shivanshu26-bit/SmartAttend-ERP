const express = require("express");
const courseController = require("../controllers/course.controller");
const { authenticate } = require("../middleware/auth.middleware");
const {
  validateBody,
  validateParams,
  validateQuery,
} = require("../validators/base.validator");
const {
  createCourseSchema,
  updateCourseSchema,
  listCourseQuerySchema,
  idParamSchema,
} = require("../validators/course.validator");

const router = express.Router();

router.use(authenticate);

router.get(
  "/",
  validateQuery(listCourseQuerySchema),
  courseController.listCourses,
);
router.post(
  "/",
  validateBody(createCourseSchema),
  courseController.createCourse,
);
router.get(
  "/:id",
  validateParams(idParamSchema),
  courseController.getCourseById,
);
router.put(
  "/:id",
  validateParams(idParamSchema),
  validateBody(updateCourseSchema),
  courseController.updateCourse,
);
router.delete(
  "/:id",
  validateParams(idParamSchema),
  courseController.deleteCourse,
);

module.exports = router;

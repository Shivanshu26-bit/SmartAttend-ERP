const express = require("express");
const enrollmentController = require("../controllers/enrollment.controller");
const { authenticate } = require("../middleware/auth.middleware");
const {
  validateBody,
  validateParams,
  validateQuery,
} = require("../validators/base.validator");
const {
  createEnrollmentSchema,
  updateEnrollmentSchema,
  listEnrollmentQuerySchema,
  idParamSchema,
} = require("../validators/enrollment.validator");

const router = express.Router();

router.use(authenticate);

router.get(
  "/",
  validateQuery(listEnrollmentQuerySchema),
  enrollmentController.listEnrollments,
);
router.post(
  "/",
  validateBody(createEnrollmentSchema),
  enrollmentController.createEnrollment,
);
router.get(
  "/:id",
  validateParams(idParamSchema),
  enrollmentController.getEnrollmentById,
);
router.put(
  "/:id",
  validateParams(idParamSchema),
  validateBody(updateEnrollmentSchema),
  enrollmentController.updateEnrollment,
);
router.delete(
  "/:id",
  validateParams(idParamSchema),
  enrollmentController.deleteEnrollment,
);

module.exports = router;

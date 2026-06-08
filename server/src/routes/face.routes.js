const express = require("express");
const faceController = require("../controllers/face.controller");
const { authenticate } = require("../middleware/auth.middleware");
const {
  validateBody,
  validateParams,
  validateQuery,
} = require("../validators/base.validator");
const {
  createFaceProfileSchema,
  createFaceEnrollmentSchema,
  listFaceProfileQuerySchema,
  matchFaceSchema,
  validateAttendanceSchema,
  idParamSchema,
} = require("../validators/face.validator");

const router = express.Router();
router.use(authenticate);

router.get(
  "/profiles",
  validateQuery(listFaceProfileQuerySchema),
  faceController.listFaceProfiles,
);
router.post(
  "/profiles",
  validateBody(createFaceProfileSchema),
  faceController.createFaceProfile,
);
router.get(
  "/profiles/:id",
  validateParams(idParamSchema),
  faceController.getFaceProfileById,
);
router.post(
  "/enrollments",
  validateBody(createFaceEnrollmentSchema),
  faceController.createFaceEnrollment,
);
router.get(
  "/enrollments/:id",
  validateParams(idParamSchema),
  faceController.getFaceEnrollmentById,
);
router.post("/match", validateBody(matchFaceSchema), faceController.matchFace);
router.post(
  "/attendance-validate",
  validateBody(validateAttendanceSchema),
  faceController.validateAttendance,
);

module.exports = router;

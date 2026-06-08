const express = require("express");
const gpsController = require("../controllers/gps.controller");
const { authenticate } = require("../middleware/auth.middleware");
const {
  validateBody,
  validateParams,
  validateQuery,
} = require("../validators/base.validator");
const {
  createGeofenceSchema,
  updateGeofenceSchema,
  listGeofenceQuerySchema,
  verifyLocationSchema,
  assignFacultyLocationSchema,
  idParamSchema,
} = require("../validators/gps.validator");

const router = express.Router();
router.use(authenticate);

router.get(
  "/geofences",
  validateQuery(listGeofenceQuerySchema),
  gpsController.listGeofences,
);
router.post(
  "/geofences",
  validateBody(createGeofenceSchema),
  gpsController.createGeofence,
);
router.get(
  "/geofences/:id",
  validateParams(idParamSchema),
  gpsController.getGeofenceById,
);
router.put(
  "/geofences/:id",
  validateParams(idParamSchema),
  validateBody(updateGeofenceSchema),
  gpsController.updateGeofence,
);
router.delete(
  "/geofences/:id",
  validateParams(idParamSchema),
  gpsController.deleteGeofence,
);
router.post(
  "/faculty-location",
  validateBody(assignFacultyLocationSchema),
  gpsController.assignFacultyLocation,
);
router.post(
  "/verify",
  validateBody(verifyLocationSchema),
  gpsController.verifyStudentLocation,
);

module.exports = router;

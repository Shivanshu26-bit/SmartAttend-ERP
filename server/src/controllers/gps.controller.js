const gpsService = require("../services/gps.service");
const ApiResponse = require("../utils/ApiResponse");

const listGeofences = async (req, res, next) => {
  try {
    const result = await gpsService.listGeofences(req.query);
    ApiResponse.paginated(
      res,
      result.items,
      result.pagination,
      "Geofences loaded successfully",
    );
  } catch (error) {
    next(error);
  }
};

const createGeofence = async (req, res, next) => {
  try {
    const geofence = await gpsService.createGeofence(req.body);
    ApiResponse.created(res, geofence, "Geofence created successfully");
  } catch (error) {
    next(error);
  }
};

const getGeofenceById = async (req, res, next) => {
  try {
    const geofence = await gpsService.getGeofenceById(req.params.id);
    ApiResponse.ok(res, geofence, "Geofence loaded successfully");
  } catch (error) {
    next(error);
  }
};

const updateGeofence = async (req, res, next) => {
  try {
    const geofence = await gpsService.updateGeofence(req.params.id, req.body);
    ApiResponse.ok(res, geofence, "Geofence updated successfully");
  } catch (error) {
    next(error);
  }
};

const deleteGeofence = async (req, res, next) => {
  try {
    await gpsService.deleteGeofence(req.params.id);
    ApiResponse.noContent(res);
  } catch (error) {
    next(error);
  }
};

const assignFacultyLocation = async (req, res, next) => {
  try {
    const faculty = await gpsService.assignFacultyLocation(req.body);
    ApiResponse.ok(res, faculty, "Faculty location assigned successfully");
  } catch (error) {
    next(error);
  }
};

const verifyStudentLocation = async (req, res, next) => {
  try {
    const verification = await gpsService.verifyStudentLocation(req.body);
    ApiResponse.ok(res, verification, "Student location verified successfully");
  } catch (error) {
    next(error);
  }
};

module.exports = {
  listGeofences,
  createGeofence,
  getGeofenceById,
  updateGeofence,
  deleteGeofence,
  assignFacultyLocation,
  verifyStudentLocation,
};

const GeofenceRepository = require("../repositories/geofence.repository");
const Faculty = require("../models/Faculty.model");
const Student = require("../models/Student.model");
const Timetable = require("../models/Timetable.model");
const AttendanceSession = require("../models/AttendanceSession.model");
const ApiError = require("../utils/ApiError");
const { validateCoordinates, isInsideRadius } = require("../utils/geoUtils");
const env = require("../config/env");

const normalizePaginationOptions = (query) => ({
  page: Number(query.page) || 1,
  limit: Math.min(Math.max(Number(query.limit) || 20, 1), 100),
  sort: query.sort || "name",
  lean: true,
});

const listGeofences = async (query) => {
  const filter = {};

  if (query.campus) {
    filter.campus = query.campus;
  }

  if (query.status) {
    filter.status = query.status;
  }

  const options = normalizePaginationOptions(query);

  if (query.search) {
    return GeofenceRepository.search(query.search, options);
  }

  return GeofenceRepository.paginate(filter, options);
};

const createGeofence = async (payload) => {
  return GeofenceRepository.create(payload);
};

const getGeofenceById = async (id) => {
  return GeofenceRepository.requireById(id, { lean: true });
};

const updateGeofence = async (id, update) => {
  return GeofenceRepository.requireUpdateById(id, update, {
    new: true,
    runValidators: true,
    context: "query",
    lean: true,
  });
};

const deleteGeofence = async (id) => {
  return GeofenceRepository.softDeleteById(id);
};

const resolveGeofence = async ({ geofenceId, timetableId }) => {
  if (geofenceId) {
    return GeofenceRepository.requireById(geofenceId);
  }

  if (timetableId) {
    const timetable = await Timetable.findOne({
      _id: timetableId,
      isDeleted: { $ne: true },
    }).lean();
    if (!timetable) {
      throw ApiError.notFound("Timetable entry not found", { timetableId });
    }

    if (!timetable.geofence) {
      throw ApiError.badRequest("Timetable entry is not linked to a geofence");
    }

    return GeofenceRepository.requireById(timetable.geofence);
  }

  return null;
};

const assignFacultyLocation = async ({ facultyId, latitude, longitude }) => {
  validateCoordinates(latitude, longitude);

  const faculty = await Faculty.findOneAndUpdate(
    { _id: facultyId, isDeleted: { $ne: true } },
    {
      $set: {
        "metadata.assignedLocation": {
          latitude,
          longitude,
          assignedAt: new Date(),
        },
      },
    },
    { new: true, runValidators: true },
  ).lean();

  if (!faculty) {
    throw ApiError.notFound("Faculty not found", { facultyId });
  }

  return faculty;
};

const verifyStudentLocation = async ({
  studentId,
  latitude,
  longitude,
  geofenceId,
  timetableId,
  facultyId,
  attendanceSessionId,
}) => {
  const [student, sessionObj] = await Promise.all([
    studentId
      ? Student.findOne({ _id: studentId, isDeleted: { $ne: true } }).lean()
      : Promise.resolve(null),
    attendanceSessionId
      ? AttendanceSession.findOne({ _id: attendanceSessionId, isDeleted: { $ne: true } }).lean()
      : Promise.resolve(null)
  ]);

  if (studentId && !student) {
    throw ApiError.notFound("Student not found", { studentId });
  }

  if (sessionObj) {
    if (sessionObj.timetableEntry) {
      timetableId = sessionObj.timetableEntry;
    } else {
      facultyId = sessionObj.faculty;
    }
  }

  const currentLocation = validateCoordinates(latitude, longitude);

  let geofence = null;
  if (geofenceId || timetableId) {
    geofence = await resolveGeofence({ geofenceId, timetableId });
  }

  if (geofence) {
    const result = isInsideRadius(
      geofence.center,
      currentLocation,
      geofence.radiusMeters,
    );
    return {
      type: "GEOFENCE",
      geofenceId: geofence._id,
      geofenceName: geofence.name,
      center: geofence.center,
      radiusMeters: geofence.radiusMeters,
      distanceMeters: result.distanceMeters,
      withinRadius: result.withinRadius,
    };
  }

  if (!facultyId) {
    throw ApiError.badRequest(
      "A geofenceId, timetableId, or facultyId is required for student location verification.",
    );
  }

  const faculty = await Faculty.findOne({
    _id: facultyId,
    isDeleted: { $ne: true },
  }).lean();
  if (!faculty) {
    throw ApiError.notFound("Faculty not found", { facultyId });
  }

  const assignedLocation = faculty.metadata?.assignedLocation;
  if (
    !assignedLocation ||
    assignedLocation.latitude === undefined ||
    assignedLocation.longitude === undefined
  ) {
    throw ApiError.badRequest(
      "Faculty has no assigned location for GPS verification.",
    );
  }

  const result = isInsideRadius(
    assignedLocation,
    currentLocation,
    env.attendance.gpsAllowedRadiusMeters,
  );

  return {
    type: "FACULTY_LOCATION",
    facultyId: faculty._id,
    facultyName: faculty.employeeId,
    center: assignedLocation,
    radiusMeters: env.attendance.gpsAllowedRadiusMeters,
    distanceMeters: result.distanceMeters,
    withinRadius: result.withinRadius,
  };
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

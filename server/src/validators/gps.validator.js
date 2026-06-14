const Joi = require("joi");
const {
  objectId,
  validateBody,
  validateParams,
  validateQuery,
} = require("./base.validator");

const idParamSchema = Joi.object({
  id: objectId.required(),
});

const listGeofenceQuerySchema = Joi.object({
  search: Joi.string().trim().max(200).allow(""),
  campus: Joi.string().trim().max(120).allow(null, ""),
  status: Joi.string().valid("ACTIVE", "INACTIVE", "DEPRECATED").allow(null),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
  sort: Joi.string().trim().default("name"),
});

const createGeofenceSchema = Joi.object({
  name: Joi.string().trim().min(3).max(120).required(),
  description: Joi.string().trim().max(400).allow(null, ""),
  center: Joi.object({
    latitude: Joi.number().min(-90).max(90).required(),
    longitude: Joi.number().min(-180).max(180).required(),
  }).required(),
  radiusMeters: Joi.number().integer().min(1).max(10000).required(),
  campus: Joi.string().trim().max(120).allow(null, ""),
  status: Joi.string()
    .valid("ACTIVE", "INACTIVE", "DEPRECATED")
    .default("ACTIVE"),
  metadata: Joi.object()
    .pattern(Joi.string().trim().min(1), Joi.any())
    .allow(null),
}).required();

const updateGeofenceSchema = createGeofenceSchema
  .fork(Object.keys(createGeofenceSchema.describe().keys), (schema) =>
    schema.optional(),
  )
  .min(1);

const verifyLocationSchema = Joi.object({
  studentId: objectId.required(),
  latitude: Joi.number().min(-90).max(90).required(),
  longitude: Joi.number().min(-180).max(180).required(),
  geofenceId: objectId.allow(null),
  timetableId: objectId.allow(null),
  facultyId: objectId.allow(null),
  attendanceSessionId: objectId.allow(null),
})
  .or("geofenceId", "timetableId", "facultyId", "attendanceSessionId")
  .required();

const assignFacultyLocationSchema = Joi.object({
  facultyId: objectId.required(),
  latitude: Joi.number().min(-90).max(90).required(),
  longitude: Joi.number().min(-180).max(180).required(),
}).required();

module.exports = {
  idParamSchema,
  listGeofenceQuerySchema,
  createGeofenceSchema,
  updateGeofenceSchema,
  verifyLocationSchema,
  assignFacultyLocationSchema,
  validateCreateGeofence: validateBody(createGeofenceSchema),
  validateUpdateGeofence: validateBody(updateGeofenceSchema),
  validateVerifyLocation: validateBody(verifyLocationSchema),
  validateAssignFacultyLocation: validateBody(assignFacultyLocationSchema),
  validateGeofenceId: validateParams(idParamSchema),
};

const Joi = require("joi");
const env = require("../config/env");
const AttendanceRecord = require("../models/AttendanceRecord.model");
const {
  validateBody,
  validateParams,
  validateQuery,
  objectId,
} = require("./base.validator");

const FACE_DESCRIPTOR_LENGTH = env.attendance.faceDescriptorDimensions;

const idParamSchema = Joi.object({
  id: objectId.required(),
});

const listAttendanceQuerySchema = Joi.object({
  search: Joi.string().trim().max(200).allow(""),
  sessionId: objectId.allow(null),
  student: objectId.allow(null),
  enrollment: objectId.allow(null),
  status: Joi.string()
    .valid(...Object.values(AttendanceRecord.statuses))
    .allow(null),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
  sort: Joi.string().trim().default("recordedAt"),
});

const verificationPayloadSchema = Joi.object({
  descriptor: Joi.array()
    .items(Joi.number().min(-1).max(1))
    .length(FACE_DESCRIPTOR_LENGTH)
    .optional(),
  image: Joi.string().trim().allow(null, ""),
  imageBase64: Joi.string().trim().allow(null, ""),
  latitude: Joi.number().min(-90).max(90).required(),
  longitude: Joi.number().min(-180).max(180).required(),
  geofenceId: objectId.allow(null),
  timetableId: objectId.allow(null),
  facultyId: objectId.allow(null),
  livenessAttemptId: objectId.required(),
})
  .or("descriptor", "image", "imageBase64")
  .required();

const attendanceRecordSchema = Joi.object({
  enrollment: objectId.allow(null),
  student: objectId.required(),
  status: Joi.string()
    .valid(...Object.values(AttendanceRecord.statuses))
    .optional(),
  reason: Joi.string().trim().max(400).allow(null, ""),
  recordedAt: Joi.date().iso().allow(null),
  metadata: Joi.object()
    .pattern(Joi.string().trim().min(1), Joi.any())
    .allow(null),
  verification: verificationPayloadSchema.optional(),
});

const createAttendanceRecordsSchema = Joi.object({
  sessionId: objectId.required(),
  records: Joi.array().items(attendanceRecordSchema).min(1).required(),
}).required();

const updateAttendanceRecordSchema = Joi.object({
  status: Joi.string()
    .valid(...Object.values(AttendanceRecord.statuses))
    .required(),
  reason: Joi.string().trim().max(400).allow(null, ""),
});

module.exports = {
  idParamSchema,
  listAttendanceQuerySchema,
  createAttendanceRecordsSchema,
  updateAttendanceRecordSchema,
  validateCreateAttendanceRecords: validateBody(createAttendanceRecordsSchema),
  validateAttendanceRecordId: validateParams(idParamSchema),
};

const Joi = require("joi");
const AttendanceRecord = require("../models/AttendanceRecord.model");
const {
  validateBody,
  validateParams,
  validateQuery,
  objectId,
} = require("./base.validator");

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

const attendanceRecordSchema = Joi.object({
  enrollment: objectId.allow(null),
  student: objectId.required(),
  status: Joi.string()
    .valid(...Object.values(AttendanceRecord.statuses))
    .required(),
  reason: Joi.string().trim().max(400).allow(null, ""),
  recordedAt: Joi.date().iso().allow(null),
  metadata: Joi.object()
    .pattern(Joi.string().trim().min(1), Joi.any())
    .allow(null),
});

const createAttendanceRecordsSchema = Joi.object({
  sessionId: objectId.required(),
  records: Joi.array().items(attendanceRecordSchema).min(1).required(),
}).required();

module.exports = {
  idParamSchema,
  listAttendanceQuerySchema,
  createAttendanceRecordsSchema,
  validateCreateAttendanceRecords: validateBody(createAttendanceRecordsSchema),
  validateAttendanceRecordId: validateParams(idParamSchema),
};

const Joi = require("joi");
const AttendanceSession = require("../models/AttendanceSession.model");
const {
  validateBody,
  validateParams,
  validateQuery,
  objectId,
} = require("./base.validator");

const idParamSchema = Joi.object({
  id: objectId.required(),
});

const listSessionQuerySchema = Joi.object({
  search: Joi.string().trim().max(200).allow(""),
  academicTerm: objectId.allow(null),
  course: objectId.allow(null),
  faculty: objectId.allow(null),
  section: Joi.string().trim().uppercase().max(50).allow(null, ""),
  status: Joi.string()
    .valid(...Object.values(AttendanceSession.statuses))
    .allow(null),
  sessionDateFrom: Joi.date().iso().allow(null),
  sessionDateTo: Joi.date().iso().allow(null),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
  sort: Joi.string().trim().default("sessionDate"),
});

const createSessionSchema = Joi.object({
  academicTerm: objectId.required(),
  department: objectId.required(),
  course: objectId.required(),
  faculty: objectId.required(),
  timetableEntry: objectId.allow(null),
  section: Joi.string().trim().uppercase().max(50).required(),
  sessionDate: Joi.date().iso().required(),
  startTime: Joi.string()
    .trim()
    .pattern(/^([01]\d|2[0-3]):([0-5]\d)$/)
    .required(),
  endTime: Joi.string()
    .trim()
    .pattern(/^([01]\d|2[0-3]):([0-5]\d)$/)
    .required(),
  sessionType: Joi.string()
    .valid(...Object.values(AttendanceSession.types))
    .default(AttendanceSession.types.LECTURE),
  location: Joi.string().trim().max(160).allow(null, ""),
  mode: Joi.string()
    .valid("IN_PERSON", "ONLINE", "HYBRID")
    .default("IN_PERSON"),
  meetingUrl: Joi.string().uri().allow(null, ""),
  notes: Joi.string().trim().max(400).allow(null, ""),
  metadata: Joi.object()
    .pattern(Joi.string().trim().min(1), Joi.any())
    .allow(null),
}).required();

const updateSessionSchema = createSessionSchema
  .fork(Object.keys(createSessionSchema.describe().keys), (schema) =>
    schema.optional(),
  )
  .min(1);

module.exports = {
  idParamSchema,
  listSessionQuerySchema,
  createSessionSchema,
  updateSessionSchema,
  validateCreateSession: validateBody(createSessionSchema),
  validateUpdateSession: validateBody(updateSessionSchema),
  validateSessionId: validateParams(idParamSchema),
};

const Joi = require("joi");
const Timetable = require("../models/Timetable.model");
const {
  validateBody,
  validateParams,
  validateQuery,
  objectId,
} = require("./base.validator");

const idParamSchema = Joi.object({
  id: objectId.required(),
});

const listTimetableQuerySchema = Joi.object({
  search: Joi.string().trim().max(200).allow(""),
  academicTerm: objectId.allow(null),
  department: objectId.allow(null),
  course: objectId.allow(null),
  faculty: objectId.allow(null),
  section: Joi.string().trim().uppercase().max(50).allow(null, ""),
  dayOfWeek: Joi.string().trim().valid("MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY", "SUNDAY").allow(null, ""),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
  sort: Joi.string().trim().default("dayOfWeek"),
});

const createTimetableSchema = Joi.object({
  academicTerm: objectId.required(),
  course: objectId.required(),
  faculty: objectId.required(),
  department: objectId.required(),
  section: Joi.string().trim().uppercase().max(50).required(),
  batchYear: Joi.number().integer().min(1900).max(2200).optional(),
  semester: Joi.number().integer().min(1).max(20).optional(),
  dayOfWeek: Joi.string()
    .trim()
    .valid("MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY", "SUNDAY")
    .required(),
  startTime: Joi.string()
    .trim()
    .pattern(/^([01]\d|2[0-3]):([0-5]\d)$/)
    .required(),
  endTime: Joi.string()
    .trim()
    .pattern(/^([01]\d|2[0-3]):([0-5]\d)$/)
    .required(),
  sessionType: Joi.string()
    .trim()
    .valid("LECTURE", "TUTORIAL", "PRACTICAL", "LAB", "SEMINAR")
    .default("LECTURE"),
  recurrence: Joi.string()
    .trim()
    .valid("WEEKLY", "ODD_WEEK", "EVEN_WEEK", "CUSTOM")
    .default("WEEKLY"),
  room: Joi.string().trim().max(80).allow(null, ""),
  building: Joi.string().trim().max(120).allow(null, ""),
  campus: Joi.string().trim().max(120).allow(null, ""),
  isOnline: Joi.boolean().default(false),
  meetingUrl: Joi.string().trim().uri().max(2048).allow(null, ""),
  effectiveFrom: Joi.date().iso().required(),
  effectiveTo: Joi.date().iso().required(),
  geofence: objectId.allow(null),
  status: Joi.string()
    .trim()
    .valid("ACTIVE", "SUSPENDED", "CANCELLED", "ARCHIVED")
    .default("ACTIVE"),
  metadata: Joi.object()
    .pattern(Joi.string().trim().min(1), Joi.any())
    .allow(null),
}).required();

const updateTimetableSchema = createTimetableSchema
  .fork(Object.keys(createTimetableSchema.describe().keys), (schema) =>
    schema.optional(),
  )
  .min(1);

module.exports = {
  idParamSchema,
  listTimetableQuerySchema,
  createTimetableSchema,
  updateTimetableSchema,
  validateCreateTimetable: validateBody(createTimetableSchema),
  validateUpdateTimetable: validateBody(updateTimetableSchema),
  validateTimetableId: validateParams(idParamSchema),
};

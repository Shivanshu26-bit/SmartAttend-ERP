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
  course: objectId.allow(null),
  faculty: objectId.allow(null),
  section: Joi.string().trim().uppercase().max(50).allow(null, ""),
  dayOfWeek: Joi.number().integer().min(0).max(6).allow(null),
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
  dayOfWeek: Joi.number().integer().min(0).max(6).required(),
  startTime: Joi.string()
    .trim()
    .pattern(/^([01]\d|2[0-3]):([0-5]\d)$/)
    .required(),
  endTime: Joi.string()
    .trim()
    .pattern(/^([01]\d|2[0-3]):([0-5]\d)$/)
    .required(),
  location: Joi.string().trim().max(160).allow(null, ""),
  mode: Joi.string()
    .trim()
    .valid("IN_PERSON", "ONLINE", "HYBRID")
    .default("IN_PERSON"),
  notes: Joi.string().trim().max(400).allow(null, ""),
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

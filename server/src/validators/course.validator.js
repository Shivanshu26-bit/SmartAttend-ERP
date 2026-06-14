const Joi = require("joi");
const Course = require("../models/Course.model");
const {
  validateBody,
  validateParams,
  validateQuery,
  objectId,
} = require("./base.validator");

const metadataSchema = Joi.object().pattern(
  Joi.string().trim().min(1),
  Joi.any(),
);
const weeklyHoursSchema = Joi.object({
  lecture: Joi.number().integer().min(0).max(40).default(0),
  tutorial: Joi.number().integer().min(0).max(40).default(0),
  practical: Joi.number().integer().min(0).max(40).default(0),
}).default({});

const idParamSchema = Joi.object({
  id: objectId.required(),
});

const listCourseQuerySchema = Joi.object({
  search: Joi.string().trim().max(200).allow(""),
  department: objectId.allow(null),
  semester: Joi.number().integer().min(1).max(20).allow(null),
  _ids: Joi.array().items(objectId).allow(null),
  status: Joi.string()
    .valid(...Object.values(Course.statuses))
    .allow(null),
  courseType: Joi.string()
    .valid(...Object.values(Course.types))
    .allow(null),
  academicLevel: Joi.string()
    .valid(...Object.values(Course.academicLevels))
    .allow(null),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
  sort: Joi.string().trim().default("code"),
});

const createCourseSchema = Joi.object({
  code: Joi.string()
    .trim()
    .uppercase()
    .pattern(/^[A-Z0-9-]+$/)
    .min(1)
    .max(30)
    .required(),
  title: Joi.string().trim().min(2).max(200).required(),
  department: objectId.required(),
  academicLevel: Joi.string()
    .valid(...Object.values(Course.academicLevels))
    .allow(null),
  courseType: Joi.string()
    .valid(...Object.values(Course.types))
    .allow(null),
  credits: Joi.number().integer().min(0).max(30).required(),
  weeklyHours: weeklyHoursSchema.allow(null),
  coordinators: Joi.array().items(objectId).unique().max(50).allow(null),
  description: Joi.string().trim().max(2000).allow(null, ""),
  outcomes: Joi.array().items(Joi.string().trim().max(500)).max(50).allow(null),
  status: Joi.string()
    .valid(...Object.values(Course.statuses))
    .allow(null),
  metadata: metadataSchema.allow(null),
}).required();

const updateCourseSchema = createCourseSchema
  .fork(Object.keys(createCourseSchema.describe().keys), (schema) =>
    schema.optional(),
  )
  .min(1);

module.exports = {
  idParamSchema,
  listCourseQuerySchema,
  createCourseSchema,
  updateCourseSchema,
  validateCreateCourse: validateBody(createCourseSchema),
  validateUpdateCourse: validateBody(updateCourseSchema),
  validateCourseId: validateParams(idParamSchema),
};

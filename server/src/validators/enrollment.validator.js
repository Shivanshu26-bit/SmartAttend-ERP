const Joi = require("joi");
const Enrollment = require("../models/Enrollment.model");
const {
  validateBody,
  validateParams,
  validateQuery,
  objectId,
} = require("./base.validator");

const idParamSchema = Joi.object({
  id: objectId.required(),
});

const listEnrollmentQuerySchema = Joi.object({
  search: Joi.string().trim().max(200).allow(""),
  student: objectId.allow(null),
  course: objectId.allow(null),
  academicTerm: objectId.allow(null),
  status: Joi.string()
    .valid(...Object.values(Enrollment.statuses))
    .allow(null),
  section: Joi.string().trim().uppercase().max(20).allow(null, ""),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
  sort: Joi.string().trim().default("enrolledAt"),
});

const createEnrollmentSchema = Joi.object({
  student: objectId.required(),
  course: objectId.required(),
  academicTerm: objectId.required(),
  faculty: objectId.allow(null),
  section: Joi.string().trim().uppercase().max(20).required(),
  batchYear: Joi.number().integer().min(1900).max(2200).required(),
  enrollmentType: Joi.string()
    .valid(...Object.values(Enrollment.types))
    .allow(null),
  status: Joi.string()
    .valid(...Object.values(Enrollment.statuses))
    .allow(null),
  attendanceRequirementPercent: Joi.number()
    .integer()
    .min(0)
    .max(100)
    .allow(null),
  metadata: Joi.object()
    .pattern(Joi.string().trim().min(1), Joi.any())
    .allow(null),
}).required();

const updateEnrollmentSchema = createEnrollmentSchema
  .fork(Object.keys(createEnrollmentSchema.describe().keys), (schema) =>
    schema.optional(),
  )
  .min(1);

module.exports = {
  idParamSchema,
  listEnrollmentQuerySchema,
  createEnrollmentSchema,
  updateEnrollmentSchema,
  validateCreateEnrollment: validateBody(createEnrollmentSchema),
  validateUpdateEnrollment: validateBody(updateEnrollmentSchema),
  validateEnrollmentId: validateParams(idParamSchema),
};

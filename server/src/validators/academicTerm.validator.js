const Joi = require("joi");
const AcademicTerm = require("../models/AcademicTerm.model");
const {
  validateBody,
  validateParams,
  validateQuery,
  objectId,
} = require("./base.validator");

const idParamSchema = Joi.object({
  id: objectId.required(),
});

const listAcademicTermQuerySchema = Joi.object({
  search: Joi.string().trim().max(200).allow(""),
  academicYear: Joi.string()
    .trim()
    .pattern(/^\d{4}-\d{4}$/)
    .allow(null, ""),
  termType: Joi.string()
    .valid(...Object.values(AcademicTerm.types))
    .allow(null),
  status: Joi.string()
    .valid(...Object.values(AcademicTerm.statuses))
    .allow(null),
  isCurrent: Joi.boolean().truthy("true").falsy("false").allow(null),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
  sort: Joi.string().trim().default("academicYear"),
});

const createAcademicTermSchema = Joi.object({
  code: Joi.string()
    .trim()
    .uppercase()
    .pattern(/^[A-Z0-9-]+$/)
    .max(40)
    .required(),
  name: Joi.string().trim().min(2).max(160).required(),
  academicYear: Joi.string()
    .trim()
    .pattern(/^\d{4}-\d{4}$/)
    .required(),
  termType: Joi.string()
    .valid(...Object.values(AcademicTerm.types))
    .required(),
  sequence: Joi.number().integer().min(1).max(12).required(),
  startDate: Joi.date().iso().required(),
  endDate: Joi.date().iso().required(),
  registrationStartDate: Joi.date().iso().allow(null),
  registrationEndDate: Joi.date().iso().allow(null),
  attendanceLockDate: Joi.date().iso().allow(null),
  status: Joi.string()
    .valid(...Object.values(AcademicTerm.statuses))
    .allow(null),
  isCurrent: Joi.boolean().default(false),
  metadata: Joi.object()
    .pattern(Joi.string().trim().min(1), Joi.any())
    .allow(null),
}).required();

const updateAcademicTermSchema = createAcademicTermSchema
  .fork(Object.keys(createAcademicTermSchema.describe().keys), (schema) =>
    schema.optional(),
  )
  .min(1);

module.exports = {
  idParamSchema,
  listAcademicTermQuerySchema,
  createAcademicTermSchema,
  updateAcademicTermSchema,
  validateCreateAcademicTerm: validateBody(createAcademicTermSchema),
  validateUpdateAcademicTerm: validateBody(updateAcademicTermSchema),
  validateAcademicTermId: validateParams(idParamSchema),
};

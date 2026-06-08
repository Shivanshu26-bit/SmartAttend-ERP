const Joi = require("joi");
const Student = require("../models/Student.model");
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
const guardianSchema = Joi.object({
  name: Joi.string().trim().max(160).allow(null, ""),
  relationship: Joi.string().trim().max(80).allow(null, ""),
  phone: Joi.string().trim().max(20).allow(null, ""),
  email: Joi.string().trim().lowercase().email().max(254).allow(null, ""),
}).allow(null);
const programSchema = Joi.object({
  name: Joi.string().trim().max(160).required(),
  code: Joi.string().trim().uppercase().max(30).required(),
  level: Joi.string()
    .valid(...Object.values(Student.programLevels))
    .required(),
}).required();

const idParamSchema = Joi.object({
  id: objectId.required(),
});

const listStudentQuerySchema = Joi.object({
  search: Joi.string().trim().max(200).allow(""),
  department: objectId.allow(null),
  status: Joi.string()
    .valid(...Object.values(Student.statuses))
    .allow(null),
  rollNumber: Joi.string().trim().uppercase().max(40).allow(null, ""),
  registrationNumber: Joi.string().trim().uppercase().max(60).allow(null, ""),
  batchYear: Joi.number().integer().min(1900).max(2200).allow(null),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
  sort: Joi.string().trim().default("rollNumber"),
});

const createStudentSchema = Joi.object({
  user: objectId.required(),
  rollNumber: Joi.string()
    .trim()
    .uppercase()
    .pattern(/^[A-Z0-9-]+$/)
    .min(1)
    .max(40)
    .required(),
  registrationNumber: Joi.string().trim().uppercase().max(60).required(),
  department: objectId.required(),
  program: programSchema,
  batchYear: Joi.number().integer().min(1900).max(2200).required(),
  currentSemester: Joi.number().integer().min(1).max(20).required(),
  section: Joi.string().trim().uppercase().max(20).allow(null, ""),
  admissionDate: Joi.date().iso().allow(null),
  guardian: guardianSchema.allow(null),
  status: Joi.string()
    .valid(...Object.values(Student.statuses))
    .allow(null),
  metadata: metadataSchema.allow(null),
}).required();

const updateStudentSchema = createStudentSchema
  .fork(Object.keys(createStudentSchema.describe().keys), (schema) =>
    schema.optional(),
  )
  .min(1);

module.exports = {
  idParamSchema,
  listStudentQuerySchema,
  createStudentSchema,
  updateStudentSchema,
  validateCreateStudent: validateBody(createStudentSchema),
  validateUpdateStudent: validateBody(updateStudentSchema),
  validateStudentId: validateParams(idParamSchema),
};

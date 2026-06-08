const Joi = require("joi");
const Faculty = require("../models/Faculty.model");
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
const qualificationSchema = Joi.object({
  degree: Joi.string().trim().max(120).allow(null, ""),
  field: Joi.string().trim().max(120).allow(null, ""),
  institution: Joi.string().trim().max(180).allow(null, ""),
  year: Joi.number().integer().min(1900).max(2200).allow(null),
}).allow(null);

const idParamSchema = Joi.object({
  id: objectId.required(),
});

const listFacultyQuerySchema = Joi.object({
  search: Joi.string().trim().max(200).allow(""),
  department: objectId.allow(null),
  status: Joi.string()
    .valid(...Object.values(Faculty.statuses))
    .allow(null),
  designation: Joi.string()
    .valid(...Object.values(Faculty.designations))
    .allow(null),
  employeeId: Joi.string().trim().uppercase().max(40).allow(null, ""),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
  sort: Joi.string().trim().default("employeeId"),
});

const createFacultySchema = Joi.object({
  user: objectId.required(),
  employeeId: Joi.string()
    .trim()
    .uppercase()
    .pattern(/^[A-Z0-9-]+$/)
    .min(1)
    .max(40)
    .required(),
  department: objectId.required(),
  designation: Joi.string()
    .valid(...Object.values(Faculty.designations))
    .required(),
  employmentType: Joi.string()
    .valid(...Object.values(Faculty.employmentTypes))
    .allow(null),
  joiningDate: Joi.date().iso().allow(null),
  officeLocation: Joi.string().trim().max(180).allow(null, ""),
  officialEmail: Joi.string()
    .trim()
    .lowercase()
    .email()
    .max(254)
    .allow(null, ""),
  phoneExtension: Joi.string().trim().max(20).allow(null, ""),
  expertise: Joi.array()
    .items(Joi.string().trim().max(120))
    .max(50)
    .allow(null),
  qualifications: Joi.array().items(qualificationSchema).max(20).allow(null),
  status: Joi.string()
    .valid(...Object.values(Faculty.statuses))
    .allow(null),
  metadata: metadataSchema.allow(null),
}).required();

const updateFacultySchema = createFacultySchema
  .fork(Object.keys(createFacultySchema.describe().keys), (schema) =>
    schema.optional(),
  )
  .min(1);

module.exports = {
  idParamSchema,
  listFacultyQuerySchema,
  createFacultySchema,
  updateFacultySchema,
  validateCreateFaculty: validateBody(createFacultySchema),
  validateUpdateFaculty: validateBody(updateFacultySchema),
  validateFacultyId: validateParams(idParamSchema),
};

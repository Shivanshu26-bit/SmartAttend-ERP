const Joi = require("joi");
const Department = require("../models/Department.model");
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

const idParamSchema = Joi.object({
  id: objectId.required(),
});

const listDepartmentQuerySchema = Joi.object({
  search: Joi.string().trim().max(200).allow(""),
  type: Joi.string()
    .valid(...Object.values(Department.types))
    .allow(null),
  status: Joi.string()
    .valid(...Object.values(Department.statuses))
    .allow(null),
  school: Joi.string().trim().max(160).allow(null),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
  sort: Joi.string().trim().default("name"),
});

const createDepartmentSchema = Joi.object({
  code: Joi.string()
    .trim()
    .uppercase()
    .pattern(/^[A-Z0-9-]+$/)
    .min(2)
    .max(20)
    .required(),
  name: Joi.string().trim().min(2).max(160).required(),
  shortName: Joi.string().trim().uppercase().max(24).allow(null, ""),
  type: Joi.string()
    .valid(...Object.values(Department.types))
    .allow(null),
  school: Joi.string().trim().max(160).allow(null, ""),
  parentDepartment: objectId.allow(null),
  headOfDepartment: objectId.allow(null),
  contactEmail: Joi.string()
    .trim()
    .lowercase()
    .email()
    .max(254)
    .allow(null, ""),
  contactPhone: Joi.string().trim().max(20).allow(null, ""),
  officeLocation: Joi.string().trim().max(180).allow(null, ""),
  description: Joi.string().trim().max(1000).allow(null, ""),
  status: Joi.string()
    .valid(...Object.values(Department.statuses))
    .allow(null),
  establishedOn: Joi.date().iso().allow(null),
  metadata: metadataSchema.allow(null),
}).required();

const updateDepartmentSchema = createDepartmentSchema
  .fork(Object.keys(createDepartmentSchema.describe().keys), (schema) =>
    schema.optional(),
  )
  .min(1);

module.exports = {
  idParamSchema,
  listDepartmentQuerySchema,
  createDepartmentSchema,
  updateDepartmentSchema,
  validateCreateDepartment: validateBody(createDepartmentSchema),
  validateUpdateDepartment: validateBody(updateDepartmentSchema),
  validateDepartmentId: validateParams(idParamSchema),
};

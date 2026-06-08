const Joi = require("joi");
const {
  validateBody,
  validateParams,
  validateQuery,
  objectId,
} = require("./base.validator");

const idParamSchema = Joi.object({
  id: objectId.required(),
});

const createODRequestSchema = Joi.object({
  course: objectId.required(),
  startDate: Joi.date().iso().required(),
  endDate: Joi.date().iso().required(),
  reason: Joi.string().trim().min(5).max(1000).required(),
  supportingDocument: Joi.string().trim().allow(""),
}).required();

const actionODRequestSchema = Joi.object({
  status: Joi.string().valid("APPROVED", "REJECTED").required(),
  comment: Joi.string().trim().allow(""),
}).required();

const adminOverrideODRequestSchema = Joi.object({
  status: Joi.string().valid("APPROVED", "REJECTED").required(),
  comment: Joi.string().trim().allow(""),
}).required();

const listODQuerySchema = Joi.object({
  status: Joi.string().valid("PENDING", "APPROVED", "REJECTED").allow(""),
  studentId: objectId.allow(""),
  courseId: objectId.allow(""),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
});

module.exports = {
  validateCreateODRequest: validateBody(createODRequestSchema),
  validateActionODRequest: validateBody(actionODRequestSchema),
  validateAdminOverrideODRequest: validateBody(adminOverrideODRequestSchema),
  validateODRequestId: validateParams(idParamSchema),
  validateODQuery: validateQuery(listODQuerySchema),
};

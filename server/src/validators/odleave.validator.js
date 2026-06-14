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
  course: objectId.optional().allow(null, ""),
  academicEvent: objectId.optional().allow(null, ""),
  startDate: Joi.date().iso().required(),
  endDate: Joi.date().iso().required(),
  reason: Joi.string().trim().min(5).max(1000).required(),
  supportingDocument: Joi.string().trim().allow(""),
  proofUrl: Joi.string().allow(null, ""),
  invitationUrl: Joi.string().allow(null, ""),
  certificateUrl: Joi.string().allow(null, ""),
}).required();

const actionODRequestSchema = Joi.object({
  status: Joi.string().valid("APPROVED", "REJECTED").required(),
  comment: Joi.string().trim().when("status", {
    is: "REJECTED",
    then: Joi.string().required().min(5).messages({
      "any.required": "A reason is mandatory for rejection.",
      "string.empty": "A reason is mandatory for rejection.",
      "string.min": "Rejection reason must be at least 5 characters long."
    }),
    otherwise: Joi.string().allow("").optional()
  }),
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

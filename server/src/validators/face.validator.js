const Joi = require("joi");
const env = require("../config/env");
const {
  validateBody,
  validateParams,
  validateQuery,
  objectId,
} = require("./base.validator");

const FACE_DESCRIPTOR_LENGTH = env.attendance.faceDescriptorDimensions;
const OWNER_MODELS = ["Student", "Faculty"];

const descriptorSchema = Joi.array()
  .items(Joi.number().required())
  .length(FACE_DESCRIPTOR_LENGTH);

const idParamSchema = Joi.object({
  id: objectId.required(),
});

const listFaceProfileQuerySchema = Joi.object({
  search: Joi.string().trim().max(200).allow(""),
  ownerModel: Joi.string()
    .valid(...OWNER_MODELS)
    .allow(null),
  ownerId: objectId.allow(null),
  active: Joi.boolean().truthy("true").falsy("false").allow(null),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
  sort: Joi.string().trim().default("createdAt"),
});

const createFaceProfileSchema = Joi.object({
  ownerModel: Joi.string()
    .valid(...OWNER_MODELS)
    .required(),
  ownerId: objectId.required(),
  descriptor: descriptorSchema.required(),
  images: Joi.array().items(Joi.string().trim().max(10 * 1024 * 1024)).allow(null),
  active: Joi.boolean().default(true),
  metadata: Joi.object()
    .pattern(Joi.string().trim().min(1), Joi.any())
    .allow(null),
}).required();

const createFaceEnrollmentSchema = Joi.object({
  studentId: objectId.required(),
  profileId: objectId.allow(null),
  descriptor: descriptorSchema.allow(null),
  image: Joi.string().trim().allow(null, ""),
  imageBase64: Joi.string().trim().allow(null, ""),
  images: Joi.array().items(Joi.string().trim().max(10 * 1024 * 1024)).allow(null),
  autoEnroll: Joi.boolean().default(true),
  metadata: Joi.object()
    .pattern(Joi.string().trim().min(1), Joi.any())
    .allow(null),
})
  .or("profileId", "descriptor", "image", "imageBase64", "images")
  .required();

const matchFaceSchema = Joi.object({
  descriptor: descriptorSchema.optional(),
  studentId: objectId.allow(null),
  image: Joi.string().trim().allow(null, ""),
  imageBase64: Joi.string().trim().allow(null, ""),
}).required();

const validateAttendanceSchema = Joi.object({
  studentId: objectId.required(),
  descriptor: descriptorSchema,
  latitude: Joi.number().min(-90).max(90).required(),
  longitude: Joi.number().min(-180).max(180).required(),
  geofenceId: objectId.allow(null),
  timetableId: objectId.allow(null),
  facultyId: objectId.allow(null),
})
  .or("geofenceId", "timetableId", "facultyId")
  .required();

module.exports = {
  idParamSchema,
  listFaceProfileQuerySchema,
  createFaceProfileSchema,
  createFaceEnrollmentSchema,
  matchFaceSchema,
  validateAttendanceSchema,
  validateCreateFaceProfile: validateBody(createFaceProfileSchema),
  validateCreateFaceEnrollment: validateBody(createFaceEnrollmentSchema),
  validateMatchFace: validateBody(matchFaceSchema),
  validateAttendance: validateBody(validateAttendanceSchema),
  validateFaceProfileId: validateParams(idParamSchema),
  validateFaceEnrollmentId: validateParams(idParamSchema),
};

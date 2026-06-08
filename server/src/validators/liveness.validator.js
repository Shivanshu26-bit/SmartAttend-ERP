const Joi = require("joi");
const {
  objectId,
  validateBody,
  validateParams,
  validateQuery,
} = require("./base.validator");

const CHALLENGE_TYPES = ["BLINK", "HEAD_MOVEMENT"];
const ATTEMPT_STATUS = ["PASS", "FAIL"];

const idParamSchema = Joi.object({
  id: objectId.required(),
});

const createLivenessChallengeSchema = Joi.object({
  studentId: objectId.required(),
  attendanceSessionId: objectId.allow(null),
  challengeType: Joi.string()
    .valid(...CHALLENGE_TYPES)
    .allow(null),
}).required();

const recordLivenessAttemptSchema = Joi.object({
  studentId: objectId.required(),
  attendanceSessionId: objectId.allow(null),
  challengeId: Joi.string().trim().required(),
  challengeType: Joi.string()
    .valid(...CHALLENGE_TYPES)
    .required(),
  challengeValue: Joi.string().trim().max(300).required(),
  score: Joi.number().min(0).max(1).required(),
  passed: Joi.boolean().required(),
  details: Joi.string().trim().max(400).allow(null, ""),
}).required();

const listLivenessAttemptsQuerySchema = Joi.object({
  studentId: objectId.allow(null),
  attendanceSessionId: objectId.allow(null),
  challengeType: Joi.string()
    .valid(...CHALLENGE_TYPES)
    .allow(null),
  status: Joi.string()
    .valid(...ATTEMPT_STATUS)
    .allow(null),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
  sort: Joi.string().trim().default("createdAt"),
});

module.exports = {
  idParamSchema,
  createLivenessChallengeSchema,
  recordLivenessAttemptSchema,
  listLivenessAttemptsQuerySchema,
  validateCreateLivenessChallenge: validateBody(createLivenessChallengeSchema),
  validateRecordLivenessAttempt: validateBody(recordLivenessAttemptSchema),
  validateListLivenessAttempts: validateQuery(listLivenessAttemptsQuerySchema),
  validateLivenessAttemptId: validateParams(idParamSchema),
};

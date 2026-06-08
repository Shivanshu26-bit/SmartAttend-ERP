const express = require("express");
const livenessController = require("../controllers/liveness.controller");
const { authenticate } = require("../middleware/auth.middleware");
const {
  validateBody,
  validateParams,
  validateQuery,
} = require("../validators/base.validator");
const {
  createLivenessChallengeSchema,
  recordLivenessAttemptSchema,
  listLivenessAttemptsQuerySchema,
  idParamSchema,
} = require("../validators/liveness.validator");

const router = express.Router();
router.use(authenticate);

router.post(
  "/challenges",
  validateBody(createLivenessChallengeSchema),
  livenessController.createLivenessChallenge,
);
router.post(
  "/attempts",
  validateBody(recordLivenessAttemptSchema),
  livenessController.recordLivenessAttempt,
);
router.get(
  "/attempts",
  validateQuery(listLivenessAttemptsQuerySchema),
  livenessController.listLivenessAttempts,
);
router.get(
  "/attempts/:id",
  validateParams(idParamSchema),
  livenessController.getLivenessAttemptById,
);

module.exports = router;

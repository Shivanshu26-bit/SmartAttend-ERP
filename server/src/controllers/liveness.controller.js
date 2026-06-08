const livenessService = require("../services/liveness.service");
const ApiResponse = require("../utils/ApiResponse");

const createLivenessChallenge = async (req, res, next) => {
  try {
    const challenge = await livenessService.createLivenessChallenge(req.body);
    ApiResponse.created(
      res,
      challenge,
      "Liveness challenge created successfully",
    );
  } catch (error) {
    next(error);
  }
};

const recordLivenessAttempt = async (req, res, next) => {
  try {
    const attempt = await livenessService.recordLivenessAttempt({
      ...req.body,
      recordedBy: req.user?.id,
    });
    ApiResponse.created(res, attempt, "Liveness attempt recorded successfully");
  } catch (error) {
    next(error);
  }
};

const listLivenessAttempts = async (req, res, next) => {
  try {
    const result = await livenessService.listLivenessAttempts(req.query);
    ApiResponse.paginated(
      res,
      result.items,
      result.pagination,
      "Liveness attempts loaded successfully",
    );
  } catch (error) {
    next(error);
  }
};

const getLivenessAttemptById = async (req, res, next) => {
  try {
    const attempt = await livenessService.getLivenessAttemptById(req.params.id);
    ApiResponse.ok(res, attempt, "Liveness attempt loaded successfully");
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createLivenessChallenge,
  recordLivenessAttempt,
  listLivenessAttempts,
  getLivenessAttemptById,
};

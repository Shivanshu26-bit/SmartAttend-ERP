const express = require("express");
const sessionController = require("../controllers/session.controller");
const { authenticate } = require("../middleware/auth.middleware");
const {
  validateBody,
  validateParams,
  validateQuery,
} = require("../validators/base.validator");
const {
  createSessionSchema,
  updateSessionSchema,
  listSessionQuerySchema,
  idParamSchema,
} = require("../validators/session.validator");

const router = express.Router();

router.use(authenticate);

router.get(
  "/",
  validateQuery(listSessionQuerySchema),
  sessionController.listSessions,
);
router.post(
  "/",
  validateBody(createSessionSchema),
  sessionController.createSession,
);
router.get(
  "/:id",
  validateParams(idParamSchema),
  sessionController.getSessionById,
);
router.put(
  "/:id",
  validateParams(idParamSchema),
  validateBody(updateSessionSchema),
  sessionController.updateSession,
);
router.post(
  "/:id/open",
  validateParams(idParamSchema),
  sessionController.openSession,
);
router.post(
  "/:id/close",
  validateParams(idParamSchema),
  sessionController.closeSession,
);
router.post(
  "/:id/cancel",
  validateParams(idParamSchema),
  sessionController.cancelSession,
);

module.exports = router;

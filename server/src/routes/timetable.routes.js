const express = require("express");
const timetableController = require("../controllers/timetable.controller");
const { authenticate } = require("../middleware/auth.middleware");
const {
  validateBody,
  validateParams,
  validateQuery,
} = require("../validators/base.validator");
const {
  createTimetableSchema,
  updateTimetableSchema,
  listTimetableQuerySchema,
  idParamSchema,
} = require("../validators/timetable.validator");

const router = express.Router();

router.use(authenticate);

router.get(
  "/",
  validateQuery(listTimetableQuerySchema),
  timetableController.listTimetableEntries,
);
router.post(
  "/",
  validateBody(createTimetableSchema),
  timetableController.createTimetableEntry,
);
router.get(
  "/my-timetable",
  timetableController.getMyTimetable,
);
router.get(
  "/:id",
  validateParams(idParamSchema),
  timetableController.getTimetableEntryById,
);
router.put(
  "/:id",
  validateParams(idParamSchema),
  validateBody(updateTimetableSchema),
  timetableController.updateTimetableEntry,
);
router.delete(
  "/:id",
  validateParams(idParamSchema),
  timetableController.deleteTimetableEntry,
);

module.exports = router;

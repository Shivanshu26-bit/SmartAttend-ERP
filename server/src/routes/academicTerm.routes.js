const express = require("express");
const academicTermController = require("../controllers/academicTerm.controller");
const { authenticate } = require("../middleware/auth.middleware");
const {
  validateBody,
  validateParams,
  validateQuery,
} = require("../validators/base.validator");
const {
  createAcademicTermSchema,
  updateAcademicTermSchema,
  listAcademicTermQuerySchema,
  idParamSchema,
} = require("../validators/academicTerm.validator");

const router = express.Router();

router.use(authenticate);

router.get(
  "/",
  validateQuery(listAcademicTermQuerySchema),
  academicTermController.listAcademicTerms,
);
router.post(
  "/",
  validateBody(createAcademicTermSchema),
  academicTermController.createAcademicTerm,
);
router.get(
  "/:id",
  validateParams(idParamSchema),
  academicTermController.getAcademicTermById,
);
router.put(
  "/:id",
  validateParams(idParamSchema),
  validateBody(updateAcademicTermSchema),
  academicTermController.updateAcademicTerm,
);
router.delete(
  "/:id",
  validateParams(idParamSchema),
  academicTermController.deleteAcademicTerm,
);

module.exports = router;

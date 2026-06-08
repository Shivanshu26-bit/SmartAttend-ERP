const express = require("express");
const reportController = require("../controllers/report.controller");
const { authenticate } = require("../middleware/auth.middleware");

const router = express.Router();

router.use(authenticate);

router.get("/export/csv", reportController.exportCSV);
router.get("/export/excel", reportController.exportExcel);
router.get("/export/pdf", reportController.exportPDF);

module.exports = router;

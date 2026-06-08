const exportService = require("../services/export.service");
const logger = require("../utils/logger");

const exportCSV = async (req, res, next) => {
  try {
    const data = await exportService.getExportData(req.query);
    const csvContent = exportService.generateCSV(data);

    res.setHeader("Content-Type", "text/csv");
    res.setHeader("Content-Disposition", `attachment; filename="attendance_report_${Date.now()}.csv"`);
    return res.status(200).send(csvContent);
  } catch (error) {
    logger.error("CSV Export failed:", error);
    next(error);
  }
};

const exportExcel = async (req, res, next) => {
  try {
    const data = await exportService.getExportData(req.query);
    const csvContent = exportService.generateCSV(data);

    // Set content type to excel compatible CSV
    res.setHeader("Content-Type", "application/vnd.ms-excel");
    res.setHeader("Content-Disposition", `attachment; filename="attendance_report_${Date.now()}.xls"`);
    return res.status(200).send(csvContent);
  } catch (error) {
    logger.error("Excel Export failed:", error);
    next(error);
  }
};

const exportPDF = async (req, res, next) => {
  try {
    const data = await exportService.getExportData(req.query);
    const htmlContent = exportService.generateHTML(data);

    res.setHeader("Content-Type", "text/html");
    return res.status(200).send(htmlContent);
  } catch (error) {
    logger.error("PDF Export failed:", error);
    next(error);
  }
};

module.exports = {
  exportCSV,
  exportExcel,
  exportPDF,
};

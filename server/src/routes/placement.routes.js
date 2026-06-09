const express = require("express");
const placementController = require("../controllers/placement.controller");
const { authenticate } = require("../middleware/auth.middleware");
const { requireRole, requireAnyRole } = require("../middleware/role.middleware");
const { ROLES } = require("../../../shared/constants/roles");

const router = express.Router();

router.use(authenticate);

// Companies
router.post("/companies", requireAnyRole(ROLES.ADMIN, ROLES.PLACEMENT_OFFICER), placementController.createCompany);
router.get("/companies", placementController.listCompanies);

// Drives
router.post("/drives", requireAnyRole(ROLES.ADMIN, ROLES.PLACEMENT_OFFICER), placementController.createDrive);
router.get("/drives", placementController.listDrives);
router.post("/drives/:driveId/apply", requireRole(ROLES.STUDENT), placementController.applyDrive);

// Applications
router.get("/applications", placementController.listApplications);
router.patch("/applications/:applicationId/status", requireAnyRole(ROLES.ADMIN, ROLES.PLACEMENT_OFFICER), placementController.updateApplicationStatus);

// Analytics
router.get("/analytics", placementController.getPlacementAnalytics);

module.exports = router;

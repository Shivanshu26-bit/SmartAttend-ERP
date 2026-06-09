const express = require("express");
const documentController = require("../controllers/document.controller");
const { authenticate } = require("../middleware/auth.middleware");
const { requireAdmin } = require("../middleware/role.middleware");

const router = express.Router();

router.use(authenticate);

// Request endpoints
router.post("/requests", documentController.createRequest);
router.get("/requests", documentController.getRequests);
router.patch("/requests/:id/approve", requireAdmin, documentController.approveRequest);
router.patch("/requests/:id/reject", requireAdmin, documentController.rejectRequest);

// Template endpoints
router.get("/templates", documentController.getTemplates);
router.put("/templates", requireAdmin, documentController.saveTemplate);

module.exports = router;

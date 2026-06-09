const express = require("express");
const eventController = require("../controllers/event.controller");
const { authenticate } = require("../middleware/auth.middleware");
const { requireAdmin } = require("../middleware/role.middleware");

const router = express.Router();

router.use(authenticate);

router.post("/", requireAdmin, eventController.createEvent);
router.get("/", eventController.getEvents);
router.delete("/:id", requireAdmin, eventController.deleteEvent);

module.exports = router;

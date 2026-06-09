const express = require("express");
const settingController = require("../controllers/setting.controller");
const { authenticate } = require("../middleware/auth.middleware");

const router = express.Router();

router.use(authenticate);

router.get("/", settingController.getSettings);
router.put("/", settingController.updateSettings);

module.exports = router;

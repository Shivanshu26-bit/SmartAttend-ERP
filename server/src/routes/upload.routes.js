const express = require("express");
const uploadController = require("../controllers/upload.controller");
const { authenticate } = require("../middleware/auth.middleware");
const { upload } = require("../config/multer");

const router = express.Router();

router.use(authenticate);

// Secure upload endpoint
router.post("/", upload.single("file"), uploadController.uploadFile);

module.exports = router;

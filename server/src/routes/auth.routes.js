const express = require("express");
const authController = require("../controllers/auth.controller");
const { authenticate, optionalAuthenticate } = require("../middleware/auth.middleware");
const {
  validateLogin,
  validateRefreshToken,
  validateLogout,
  validatePasswordResetRequest,
  validatePasswordResetConfirm
} = require("../validators/auth.validator");

const router = express.Router();

router.post("/login", validateLogin, authController.login);
router.post("/refresh-token", validateRefreshToken, authController.refreshToken);
router.post("/logout", optionalAuthenticate, validateLogout, authController.logout);
router.get("/me", authenticate, authController.me);
router.post("/password-reset/request", validatePasswordResetRequest, authController.requestPasswordReset);
router.post("/password-reset/confirm", validatePasswordResetConfirm, authController.confirmPasswordReset);

module.exports = router;

const express = require("express");
const authController = require("../controllers/auth.controller");
const invitationController = require("../controllers/invitation.controller");
const { authenticate, optionalAuthenticate } = require("../middleware/auth.middleware");
const { requireAdmin } = require("../middleware/role.middleware");
const {
  validateLogin,
  validateRefreshToken,
  validateLogout,
  validatePasswordResetRequest,
  validatePasswordResetConfirm,
  validateGoogleLogin,
  validateRegister
} = require("../validators/auth.validator");

const router = express.Router();

router.post("/login", validateLogin, authController.login);
router.post("/register", validateRegister, authController.register);
router.post("/google", validateGoogleLogin, authController.googleLogin);
router.post("/refresh-token", validateRefreshToken, authController.refreshToken);
router.post("/logout", optionalAuthenticate, validateLogout, authController.logout);
router.get("/me", authenticate, authController.me);
router.post("/password-reset/request", validatePasswordResetRequest, authController.requestPasswordReset);
router.post("/password-reset/confirm", validatePasswordResetConfirm, authController.confirmPasswordReset);

router.post("/change-password", authenticate, authController.changePassword);

router.post("/verify-email/request", authController.requestEmailVerification);
router.post("/verify-email/confirm", authController.confirmEmailVerification);

router.post("/invite", authenticate, requireAdmin, invitationController.inviteUser);
router.get("/invite/verify", invitationController.verifyInvite);
router.post("/invite/accept", invitationController.acceptInvite);

module.exports = router;

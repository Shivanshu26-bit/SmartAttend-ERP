const authService = require("../services/auth.service");
const ApiResponse = require("../utils/ApiResponse");

const getClientContext = (req) => ({
  requestId: req.requestId,
  route: `${req.method} ${req.originalUrl}`,
  ipAddress: req.ip,
  userAgent: req.get("user-agent"),
  deviceId: req.get("x-device-id") || req.body.deviceId,
  deviceFingerprint: req.get("x-device-fingerprint") || req.body.deviceFingerprint,
  deviceName: req.body.deviceName,
  deviceType: req.body.deviceType,
  platform: req.body.platform,
  browser: req.body.browser,
  os: req.body.os
});

const login = async (req, res, next) => {
  try {
    const result = await authService.login({
      email: req.body.email,
      password: req.body.password,
      context: getClientContext(req)
    });

    ApiResponse.ok(res, result, "Login successful");
  } catch (error) {
    next(error);
  }
};

const googleLogin = async (req, res, next) => {
  try {
    const result = await authService.loginWithGoogle({
      idToken: req.body.idToken,
      context: getClientContext(req)
    });

    ApiResponse.ok(res, result, "Google Login successful");
  } catch (error) {
    next(error);
  }
};

const refreshToken = async (req, res, next) => {
  try {
    const result = await authService.refreshAccessToken({
      refreshToken: req.body.refreshToken,
      context: getClientContext(req)
    });

    ApiResponse.ok(res, result, "Token refreshed successfully");
  } catch (error) {
    next(error);
  }
};

const logout = async (req, res, next) => {
  try {
    const result = await authService.logout({
      refreshToken: req.body.refreshToken,
      user: req.user,
      revokeAll: req.body.revokeAll === true,
      context: getClientContext(req)
    });

    const { logEvent } = require("../services/audit.service");
    await logEvent({
      req,
      action: "auth.logout",
      entityType: "User",
      entityId: req.user?._id,
      message: `User logged out. Revoke all: ${req.body.revokeAll === true}`,
    });

    ApiResponse.ok(res, result, "Logout successful");
  } catch (error) {
    next(error);
  }
};

const me = async (req, res, next) => {
  try {
    const user = await authService.getCurrentUser(req.user._id);
    ApiResponse.ok(res, { user }, "Current user loaded");
  } catch (error) {
    next(error);
  }
};

const requestPasswordReset = async (req, res, next) => {
  try {
    const result = await authService.requestPasswordReset({
      email: req.body.email,
      context: getClientContext(req)
    });

    ApiResponse.ok(res, result, "If the account exists, password reset instructions will be issued");
  } catch (error) {
    next(error);
  }
};

const confirmPasswordReset = async (req, res, next) => {
  try {
    const result = await authService.confirmPasswordReset({
      token: req.body.token,
      password: req.body.password,
      context: getClientContext(req)
    });

    ApiResponse.ok(res, result, "Password reset successful");
  } catch (error) {
    next(error);
  }
};

const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const context = getClientContext(req);
    const result = await authService.changePassword({
      userId: req.user._id,
      currentPassword,
      newPassword,
      context
    });
    ApiResponse.ok(res, result, "Password changed successfully");
  } catch (error) {
    next(error);
  }
};

const requestEmailVerification = async (req, res, next) => {
  try {
    const { email } = req.body;
    const context = getClientContext(req);
    const result = await authService.requestEmailVerification({ email, context });
    ApiResponse.ok(res, result, "Verification email sent successfully");
  } catch (error) {
    next(error);
  }
};

const register = async (req, res, next) => {
  try {
    const result = await authService.registerStudent({
      email: req.body.email,
      password: req.body.password,
      firstName: req.body.firstName,
      lastName: req.body.lastName,
      rollNumber: req.body.rollNumber,
      phone: req.body.phone,
      context: getClientContext(req)
    });
    ApiResponse.created(res, result, "Student registered successfully");
  } catch (error) {
    next(error);
  }
};

const confirmEmailVerification = async (req, res, next) => {
  try {
    const { token } = req.body;
    const context = getClientContext(req);
    const result = await authService.confirmEmailVerification({ token, context });
    ApiResponse.ok(res, result, "Email verified successfully");
  } catch (error) {
    next(error);
  }
};

module.exports = {
  login,
  googleLogin,
  refreshToken,
  logout,
  me,
  requestPasswordReset,
  confirmPasswordReset,
  changePassword,
  requestEmailVerification,
  confirmEmailVerification,
  register
};

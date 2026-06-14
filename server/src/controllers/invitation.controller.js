const invitationService = require("../services/invitation.service");
const ApiResponse = require("../utils/ApiResponse");

const inviteUser = async (req, res, next) => {
  try {
    const { email, role, metadata } = req.body;
    const result = await invitationService.createInvitation({
      email,
      role,
      metadata,
      invitedByUserId: req.user._id
    });
    ApiResponse.ok(res, result, "Invitation sent successfully");
  } catch (error) {
    next(error);
  }
};

const verifyInvite = async (req, res, next) => {
  try {
    const { token } = req.query;
    const result = await invitationService.verifyInvitation(token);
    ApiResponse.ok(res, result, "Invitation token verified");
  } catch (error) {
    next(error);
  }
};

const acceptInvite = async (req, res, next) => {
  try {
    const { token, password, firstName, lastName } = req.body;
    const context = {
      requestId: req.requestId,
      route: `${req.method} ${req.originalUrl}`,
      ipAddress: req.ip,
      userAgent: req.get("user-agent")
    };
    const result = await invitationService.acceptInvitation({
      token,
      password,
      firstName,
      lastName,
      context
    });
    ApiResponse.ok(res, result, "Invitation accepted and logged in successfully");
  } catch (error) {
    next(error);
  }
};

module.exports = {
  inviteUser,
  verifyInvite,
  acceptInvite
};

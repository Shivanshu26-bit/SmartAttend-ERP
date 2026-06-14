const crypto = require("crypto");
const mongoose = require("mongoose");
const Invitation = require("../models/Invitation.model");
const User = require("../models/User.model");
const Student = require("../models/Student.model");
const Faculty = require("../models/Faculty.model");
const ParentProfile = require("../models/ParentProfile.model");
const authService = require("./auth.service");
const ApiError = require("../utils/ApiError");
const logger = require("../utils/logger");

const createInvitation = async ({ email, role, metadata = {}, invitedByUserId }) => {
  const existingUser = await User.findOne({ email: email.toLowerCase(), isDeleted: { $ne: true } });
  if (existingUser) {
    throw ApiError.badRequest("A user with this email address already exists.");
  }

  // Remove existing pending invitations for this email to avoid duplicates
  await Invitation.deleteMany({ email: email.toLowerCase(), status: "PENDING" });

  const token = crypto.randomBytes(32).toString("hex");
  const tokenHash = Invitation.hashToken(token);
  
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours validity

  const invitation = await Invitation.create({
    email,
    role,
    tokenHash,
    metadata,
    invitedBy: invitedByUserId,
    status: "PENDING",
    expiresAt
  });

  const inviteUrl = `${process.env.APP_URL || "http://localhost:5173"}/invite/accept?token=${token}`;
  
  // Log simulated invitation mail delivery
  logger.info(`[INVITATION EMAIL SENT] To: ${email} | URL: ${inviteUrl}`);
  
  const emailService = require("./email.service");
  emailService.sendInvitationEmail(email, inviteUrl, role).catch((err) => {
    logger.error("Failed to send invitation email:", err);
  });

  return {
    invitation,
    inviteUrl,
    token // Send token back in non-production for easy testing
  };
};

const verifyInvitation = async (token) => {
  const tokenHash = Invitation.hashToken(token);
  const invitation = await Invitation.findOne({ tokenHash, status: "PENDING" }).populate("invitedBy", "firstName lastName email");

  if (!invitation || invitation.isExpired) {
    throw ApiError.badRequest("The invitation link is invalid or has expired.");
  }

  return invitation;
};

const acceptInvitation = async ({ token, password, firstName, lastName, context = {} }) => {
  const invitation = await verifyInvitation(token);
  
  const session = await mongoose.startSession();
  let result = null;

  try {
    await session.withTransaction(async () => {
      // Create User
      const user = await User.create(
        [
          {
            email: invitation.email,
            passwordHash: password,
            firstName,
            lastName,
            role: invitation.role,
            status: "ACTIVE",
            emailVerifiedAt: new Date()
          }
        ],
        { session }
      );

      const createdUser = user[0];

      // Create profile based on role
      if (invitation.role === "FACULTY") {
        const faculty = await Faculty.create(
          [
            {
              user: createdUser._id,
              employeeId: invitation.metadata.employeeId || `EMP-${Date.now().toString().slice(-6)}`,
              school: invitation.metadata.school,
              department: invitation.metadata.department,
              designation: invitation.metadata.designation || "Assistant Professor",
              status: "ACTIVE"
            }
          ],
          { session }
        );
        createdUser.facultyProfile = faculty[0]._id;
      } else if (invitation.role === "PARENT") {
        const parent = await ParentProfile.create(
          [
            {
              user: createdUser._id,
              students: invitation.metadata.students || [],
              phone: invitation.metadata.phone || "",
              relationship: invitation.metadata.relationship || "Father"
            }
          ],
          { session }
        );
        createdUser.parentProfile = parent[0]._id;
      } else if (invitation.role === "STUDENT") {
        const student = await Student.create(
          [
            {
              user: createdUser._id,
              rollNumber: invitation.metadata.rollNumber,
              registrationNumber: invitation.metadata.registrationNumber || `REG-${invitation.metadata.rollNumber}`,
              school: invitation.metadata.school,
              department: invitation.metadata.department,
              program: invitation.metadata.program,
              batchYear: invitation.metadata.batchYear || new Date().getFullYear(),
              currentSemester: invitation.metadata.currentSemester || 1,
              section: invitation.metadata.section || "A",
              status: "ACTIVE"
            }
          ],
          { session }
        );
        createdUser.studentProfile = student[0]._id;
      }

      await createdUser.save({ session });

      // Invalidate invitation
      invitation.status = "ACCEPTED";
      await invitation.save({ session });

      // Log login session
      result = await authService.login({
        email: invitation.email,
        password,
        context
      });
    });

    return result;
  } finally {
    await session.endSession();
  }
};

module.exports = {
  createInvitation,
  verifyInvitation,
  acceptInvitation
};

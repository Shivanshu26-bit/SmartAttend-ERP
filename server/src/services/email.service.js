const nodemailer = require("nodemailer");
const logger = require("../utils/logger");
const env = require("../config/env");

const smtpHost = env.mail.smtpHost;
const smtpPort = env.mail.smtpPort;
const smtpUser = env.mail.smtpUser;
const smtpPass = env.mail.smtpPass;
const smtpFrom = env.mail.smtpFrom;
const smtpSecure = env.mail.smtpSecure;

let transporter;

const initializeTransporter = async () => {
  if (transporter) return transporter;

  if (smtpHost) {
    logger.info(`Initializing SMTP transporter using ${smtpHost}:${smtpPort}`);
    transporter = nodemailer.createTransport({
      host: smtpHost,
      port: Number(smtpPort),
      secure: smtpSecure,
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
    });
  } else {
    logger.warn("SMTP_HOST not specified. Attempting to create an Ethereal SMTP test account...");
    try {
      const testAccount = await nodemailer.createTestAccount();
      logger.info(`Created Ethereal SMTP test account user: ${testAccount.user}`);
      transporter = nodemailer.createTransport({
        host: "smtp.ethereal.email",
        port: 587,
        secure: false,
        auth: {
          user: testAccount.user,
          pass: testAccount.pass,
        },
      });
      transporter.isTest = true;
    } catch (err) {
      logger.error("Failed to create Ethereal test account. Falling back to console logger:", err);
      transporter = {
        sendMail: async (mailOptions) => {
          logger.info(`[Console Email Service fallback]
To: ${mailOptions.to}
From: ${mailOptions.from}
Subject: ${mailOptions.subject}
Body (Text): ${mailOptions.text}
---------------------------------------------`);
          return { messageId: "console-log-msg-" + Date.now() };
        },
      };
    }
  }
  return transporter;
};

// Send generic email
const sendEmail = async (to, subject, text, html) => {
  try {
    const client = await initializeTransporter();
    const info = await client.sendMail({
      from: smtpFrom || "noreply@smartattend.edu",
      to,
      subject,
      text,
      html,
    });
    logger.info(`Email sent: ${info.messageId} to ${to}`);
    if (client.isTest) {
      const previewUrl = nodemailer.getTestMessageUrl(info);
      logger.info(`[SMTP Ethereal Sandbox Link]: ${previewUrl}`);
      info.previewUrl = previewUrl;
    }
    return info;
  } catch (error) {
    logger.error(`Failed to send email to ${to}:`, error);
    throw error;
  }
};

// Template wrappers
const sendPasswordResetEmail = async (email, resetUrl, name = "User") => {
  const subject = "Password Reset Request - SmartAttend ERP";
  const text = `Hello ${name},\n\nYou requested a password reset. Please click the following link to reset your password:\n${resetUrl}\n\nThis link will expire in 15 minutes.\n\nIf you did not request this, please ignore this email.`;
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #1e293b; background-color: #0f172a; color: #f1f5f9; border-radius: 8px;">
      <h2 style="color: #06b6d4; text-align: center;">SmartAttend ERP</h2>
      <hr style="border-color: #334155; margin-bottom: 20px;" />
      <p>Hello <strong>${name}</strong>,</p>
      <p>We received a request to reset your password. You can do so by clicking the button below:</p>
      <div style="text-align: center; margin: 30px 0;">
        <a href="${resetUrl}" style="background-color: #06b6d4; color: #0f172a; padding: 12px 24px; border-radius: 6px; font-weight: bold; text-decoration: none; display: inline-block;">Reset Password</a>
      </div>
      <p style="color: #94a3b8; font-size: 13px;">This button is valid for 15 minutes. If you did not make this request, please disregard this email.</p>
      <hr style="border-color: #334155; margin-top: 30px;" />
      <p style="text-align: center; font-size: 11px; color: #64748b;">SmartAttend ERP • Academic Portal</p>
    </div>
  `;
  return sendEmail(email, subject, text, html);
};

const sendEmailVerificationEmail = async (email, verifyUrl, name = "User") => {
  const subject = "Verify Your Email Address - SmartAttend ERP";
  const text = `Hello ${name},\n\nPlease verify your email address by clicking the link below:\n${verifyUrl}\n\nThis link is valid for 24 hours.`;
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #1e293b; background-color: #0f172a; color: #f1f5f9; border-radius: 8px;">
      <h2 style="color: #06b6d4; text-align: center;">SmartAttend ERP</h2>
      <hr style="border-color: #334155; margin-bottom: 20px;" />
      <p>Hello <strong>${name}</strong>,</p>
      <p>Thank you for registering. Please verify your email address by clicking the button below:</p>
      <div style="text-align: center; margin: 30px 0;">
        <a href="${verifyUrl}" style="background-color: #06b6d4; color: #0f172a; padding: 12px 24px; border-radius: 6px; font-weight: bold; text-decoration: none; display: inline-block;">Verify Email</a>
      </div>
      <p style="color: #94a3b8; font-size: 13px;">This button is valid for 24 hours. If you did not register for this account, you can ignore this email.</p>
      <hr style="border-color: #334155; margin-top: 30px;" />
      <p style="text-align: center; font-size: 11px; color: #64748b;">SmartAttend ERP • Academic Portal</p>
    </div>
  `;
  return sendEmail(email, subject, text, html);
};

const sendInvitationEmail = async (email, inviteUrl, role = "User") => {
  const subject = "Academic Portal Invitation - SmartAttend ERP";
  const text = `Hello,\n\nYou have been invited to join SmartAttend ERP as a ${role}. Click the link below to set up your account:\n${inviteUrl}\n\nThis invitation is valid for 24 hours.`;
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #1e293b; background-color: #0f172a; color: #f1f5f9; border-radius: 8px;">
      <h2 style="color: #06b6d4; text-align: center;">SmartAttend ERP</h2>
      <hr style="border-color: #334155; margin-bottom: 20px;" />
      <p>Hello,</p>
      <p>You have been invited to join the SmartAttend ERP Academic Portal as a <strong>${role}</strong>.</p>
      <p>Please click the button below to accept your invitation and set up your account credentials:</p>
      <div style="text-align: center; margin: 30px 0;">
        <a href="${inviteUrl}" style="background-color: #06b6d4; color: #0f172a; padding: 12px 24px; border-radius: 6px; font-weight: bold; text-decoration: none; display: inline-block;">Accept Invitation</a>
      </div>
      <p style="color: #94a3b8; font-size: 13px;">This invitation link will expire in 24 hours.</p>
      <hr style="border-color: #334155; margin-top: 30px;" />
      <p style="text-align: center; font-size: 11px; color: #64748b;">SmartAttend ERP • Academic Portal</p>
    </div>
  `;
  return sendEmail(email, subject, text, html);
};

const sendLowAttendanceWarningEmail = async (email, courseName, attendancePercentage, name = "Student") => {
  const subject = "Attendance Warning - Action Required";
  const text = `Hello ${name},\n\nYour attendance in ${courseName} is currently ${attendancePercentage}%, which is below the mandatory 75% threshold. Please meet with your course coordinator to discuss this.\n\nSmartAttend ERP Academic Office`;
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #1e293b; background-color: #0f172a; color: #f1f5f9; border-radius: 8px;">
      <h2 style="color: #ef4444; text-align: center;">SmartAttend Attendance Warning</h2>
      <hr style="border-color: #334155; margin-bottom: 20px;" />
      <p>Hello <strong>${name}</strong>,</p>
      <p>Your overall attendance in the course <strong>${courseName}</strong> has dropped below the required academic threshold:</p>
      <div style="background-color: #1e1b4b; border: 1px solid #ef4444; border-radius: 8px; padding: 15px; margin: 20px 0; text-align: center;">
        <span style="font-size: 24px; font-weight: bold; color: #ef4444;">Current Attendance: ${attendancePercentage}%</span>
        <p style="margin: 5px 0 0 0; color: #cbd5e1; font-size: 14px;">Minimum Required: 75%</p>
      </div>
      <p>Failing to maintain a 75% attendance record may disqualify you from registering or appearing for examinations. Please verify your logs and meet with your course instructor as soon as possible.</p>
      <hr style="border-color: #334155; margin-top: 30px;" />
      <p style="text-align: center; font-size: 11px; color: #64748b;">SmartAttend ERP • Academic Office</p>
    </div>
  `;
  return sendEmail(email, subject, text, html);
};

const sendSessionCreatedEmail = async (email, courseName, sessionDetails, name = "Student") => {
  const { date, startTime, endTime, type, location } = sessionDetails;
  const subject = `New Attendance Session Scheduled: ${courseName}`;
  const text = `Hello ${name},\n\nA new attendance session has been created for ${courseName}.\nDate: ${date}\nTime: ${startTime} - ${endTime}\nType: ${type}\nLocation: ${location || "IN_PERSON"}\n\nPlease attend on time.\nSmartAttend ERP`;
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #1e293b; background-color: #0f172a; color: #f1f5f9; border-radius: 8px;">
      <h2 style="color: #06b6d4; text-align: center;">New Attendance Session</h2>
      <hr style="border-color: #334155; margin-bottom: 20px;" />
      <p>Hello <strong>${name}</strong>,</p>
      <p>An attendance session has been scheduled for your course <strong>${courseName}</strong>:</p>
      <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
        <tr>
          <td style="padding: 8px; border-bottom: 1px solid #334155; color: #94a3b8; font-weight: bold;">Date</td>
          <td style="padding: 8px; border-bottom: 1px solid #334155;">${date}</td>
        </tr>
        <tr>
          <td style="padding: 8px; border-bottom: 1px solid #334155; color: #94a3b8; font-weight: bold;">Time</td>
          <td style="padding: 8px; border-bottom: 1px solid #334155;">${startTime} - ${endTime}</td>
        </tr>
        <tr>
          <td style="padding: 8px; border-bottom: 1px solid #334155; color: #94a3b8; font-weight: bold;">Type</td>
          <td style="padding: 8px; border-bottom: 1px solid #334155;">${type}</td>
        </tr>
        <tr>
          <td style="padding: 8px; border-bottom: 1px solid #334155; color: #94a3b8; font-weight: bold;">Location</td>
          <td style="padding: 8px; border-bottom: 1px solid #334155;">${location || "Classroom"}</td>
        </tr>
      </table>
      <p>Please make sure to verify your location or face profile prior to joining the session.</p>
      <hr style="border-color: #334155; margin-top: 30px;" />
      <p style="text-align: center; font-size: 11px; color: #64748b;">SmartAttend ERP • Notification System</p>
    </div>
  `;
  return sendEmail(email, subject, text, html);
};

module.exports = {
  sendEmail,
  sendPasswordResetEmail,
  sendEmailVerificationEmail,
  sendInvitationEmail,
  sendLowAttendanceWarningEmail,
  sendSessionCreatedEmail,
};

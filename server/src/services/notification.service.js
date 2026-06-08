const Notification = require("../models/Notification.model");
const emailService = require("./email.service");
const User = require("../models/User.model");
const logger = require("../utils/logger");

const createNotification = async (payload) => {
  const { recipientId, title, message, type, metadata } = payload;
  try {
    const notification = await Notification.create({
      recipient: recipientId,
      title,
      message,
      type,
      metadata,
    });
    
    // Find recipient to get email
    const userRec = await User.findById(recipientId);
    if (userRec && userRec.email) {
      // Send a generic email fallback for general system notifications if not handled by templates
      if (!["PASSWORD_RESET", "LOW_ATTENDANCE", "SESSION_CREATED"].includes(type)) {
        await emailService.sendEmail(
          userRec.email,
          title,
          message,
          `<div style="font-family: Arial, sans-serif; background-color: #0f172a; color: #f1f5f9; padding: 20px; border-radius: 8px;">
             <h2 style="color: #06b6d4;">${title}</h2>
             <p>${message}</p>
           </div>`
        );
      }
    }

    return notification;
  } catch (error) {
    logger.error("Failed to create notification:", error);
    throw error;
  }
};

const sendPasswordReset = async (userRec, resetUrl) => {
  try {
    await createNotification({
      recipientId: userRec._id,
      title: "Password Reset Request",
      message: `You requested a password reset. Use this link: ${resetUrl}`,
      type: "PASSWORD_RESET",
    });
    // Send templated email
    await emailService.sendPasswordResetEmail(userRec.email, resetUrl, userRec.firstName);
  } catch (error) {
    logger.error(`Failed to send password reset to ${userRec.email}:`, error);
  }
};

const sendLowAttendanceWarning = async (studentRec, courseName, percentage) => {
  try {
    const userRec = studentRec.user?._id ? studentRec.user : await User.findById(studentRec.user);
    if (!userRec) return;

    await createNotification({
      recipientId: userRec._id,
      title: "Low Attendance Warning Alert",
      message: `Your overall attendance in ${courseName} is ${percentage}%, falling below the 75% requirement.`,
      type: "LOW_ATTENDANCE",
      metadata: { courseName, percentage },
    });

    await emailService.sendLowAttendanceWarningEmail(
      userRec.email,
      courseName,
      percentage,
      userRec.firstName
    );
  } catch (error) {
    logger.error("Failed to send low attendance warning:", error);
  }
};

const sendSessionCreated = async (studentRec, courseName, sessionDetails) => {
  try {
    const userRec = studentRec.user?._id ? studentRec.user : await User.findById(studentRec.user);
    if (!userRec) return;

    await createNotification({
      recipientId: userRec._id,
      title: `New Session Scheduled: ${courseName}`,
      message: `A new attendance session has been scheduled for ${courseName} on ${sessionDetails.date} at ${sessionDetails.startTime}.`,
      type: "SESSION_CREATED",
      metadata: { courseName, sessionDetails },
    });

    await emailService.sendSessionCreatedEmail(
      userRec.email,
      courseName,
      sessionDetails,
      userRec.firstName
    );
  } catch (error) {
    logger.error("Failed to send session created notification:", error);
  }
};

const listNotificationsForUser = async (userId, query = {}) => {
  const limit = Number(query.limit) || 20;
  const page = Number(query.page) || 1;
  const skip = (page - 1) * limit;

  const filter = { recipient: userId, isDeleted: false };
  if (query.isRead !== undefined) {
    filter.isRead = query.isRead === "true";
  }

  const [items, total] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Notification.countDocuments(filter),
  ]);

  return {
    items,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
    },
  };
};

const markAsRead = async (notificationId) => {
  const notification = await Notification.findByIdAndUpdate(
    notificationId,
    { isRead: true, readAt: new Date() },
    { new: true }
  );
  return notification;
};

module.exports = {
  createNotification,
  sendPasswordReset,
  sendLowAttendanceWarning,
  sendSessionCreated,
  listNotificationsForUser,
  markAsRead,
};

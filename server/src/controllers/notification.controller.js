const notificationService = require("../services/notification.service");
const ApiResponse = require("../utils/ApiResponse");

const listNotifications = async (req, res, next) => {
  try {
    const result = await notificationService.listNotificationsForUser(req.user.id, req.query);
    ApiResponse.paginated(
      res,
      result.items,
      result.pagination,
      "Notifications loaded successfully."
    );
  } catch (error) {
    next(error);
  }
};

const markAsRead = async (req, res, next) => {
  try {
    const notification = await notificationService.markAsRead(req.params.id);
    ApiResponse.ok(res, notification, "Notification marked as read successfully.");
  } catch (error) {
    next(error);
  }
};

module.exports = {
  listNotifications,
  markAsRead,
};

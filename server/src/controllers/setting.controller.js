const SystemSetting = require("../models/SystemSetting.model");
const ApiResponse = require("../utils/ApiResponse");

const getSettings = async (req, res, next) => {
  try {
    const settings = await SystemSetting.find({});
    if (settings.length === 0) {
      const defaults = [
        { key: "GEOFENCE_RADIUS", value: 30, description: "Maximum allowed GPS distance in meters" },
        { key: "FACE_MATCH_THRESHOLD", value: 0.82, description: "Confidence score threshold for facial matching (0 to 1)" },
        { key: "LIVENESS_CHALLENGE_TIMEOUT", value: 60, description: "Timeout for liveness check challenges in seconds" },
      ];
      const created = await SystemSetting.insertMany(defaults);
      return ApiResponse.ok(res, created, "Default system settings loaded");
    }
    ApiResponse.ok(res, settings, "System settings loaded successfully");
  } catch (error) {
    next(error);
  }
};

const updateSettings = async (req, res, next) => {
  try {
    const { settings } = req.body;
    if (!Array.isArray(settings)) {
      return res.status(400).json({ success: false, message: "Settings array is required" });
    }

    const promises = settings.map(async ({ key, value }) => {
      return SystemSetting.findOneAndUpdate(
        { key },
        { value },
        { new: true, upsert: true }
      );
    });

    const updated = await Promise.all(promises);
    ApiResponse.ok(res, updated, "System settings updated successfully");
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getSettings,
  updateSettings,
};

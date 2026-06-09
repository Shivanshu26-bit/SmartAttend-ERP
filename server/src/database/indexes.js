const logger = require("../utils/logger");

const coreModels = [
  require("../models/User.model"),
  require("../models/RefreshToken.model"),
  require("../models/PasswordResetToken.model"),
  require("../models/LoginAttempt.model"),
  require("../models/Device.model"),
  require("../models/AuditLog.model"),
  require("../models/Department.model"),
  require("../models/Course.model"),
  require("../models/Faculty.model"),
  require("../models/Student.model"),
  require("../models/Enrollment.model"),
  require("../models/AcademicTerm.model"),
  require("../models/Timetable.model"),
  require("../models/AttendanceRecord.model"),
  require("../models/Gradebook.model"),
  require("../models/ParentProfile.model"),
  require("../models/Company.model"),
  require("../models/PlacementDrive.model"),
  require("../models/PlacementApplication.model"),
  require("../models/FeeStructure.model"),
  require("../models/FeePayment.model")
];

const createCoreIndexes = async ({ sync = false } = {}) => {
  const results = [];

  for (const model of coreModels) {
    const startedAt = Date.now();
    logger.info("Ensuring MongoDB indexes", {
      model: model.modelName,
      mode: sync ? "syncIndexes" : "createIndexes"
    });

    const result = sync ? await model.syncIndexes() : await model.createIndexes();

    results.push({
      model: model.modelName,
      durationMs: Date.now() - startedAt,
      result
    });

    logger.info("MongoDB indexes ensured", {
      model: model.modelName,
      durationMs: Date.now() - startedAt
    });
  }

  return results;
};

module.exports = {
  coreModels,
  createCoreIndexes
};

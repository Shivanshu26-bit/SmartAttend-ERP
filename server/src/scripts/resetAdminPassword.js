const { connectDatabase, disconnectDatabase } = require("../config/database");
const User = require("../models/User.model");
const logger = require("../utils/logger");

const run = async () => {
  await connectDatabase();

  const email = "admin@smartattend.edu";
  const newPassword = "Admin@123456";

  const user = await User.findOne({
    email: User.normalizeEmail(email),
    isDeleted: { $ne: true }
  }).select("+passwordHash");

  if (!user) {
    logger.error(`User with email ${email} not found.`);
    await disconnectDatabase();
    process.exit(1);
  }

  logger.info(`Found user ${user.email}. Attempting to reset password.`);

  // Set the new password and save (mongoose pre-save hook will hash it)
  user.passwordHash = newPassword;
  user.failedLoginCount = 0;
  user.lockUntil = undefined;
  await user.save();

  logger.info("Password successfully updated. Verifying connection and login logic...");

  // Reload the user and check
  const reloadedUser = await User.findOne({ _id: user._id }).select("+passwordHash");
  const loginSucceeded = await reloadedUser.verifyPassword(newPassword);

  if (loginSucceeded) {
    logger.info("Verification succeeded! The new password can be used to log in.");
    console.log(`\n==================================================`);
    console.log(`SUCCESS: Admin password reset completed.`);
    console.log(`Email: ${email}`);
    console.log(`Password: ${newPassword}`);
    console.log(`==================================================\n`);
  } else {
    logger.error("Verification failed. The saved password hash does not match.");
  }

  await disconnectDatabase();
};

run().catch(async (error) => {
  logger.error("Admin password reset script failed", {
    message: error.message,
    stack: error.stack
  });
  await disconnectDatabase().catch(() => {});
  process.exit(1);
});

const { connectDatabase, disconnectDatabase } = require("../../config/database");
const { createCoreIndexes } = require("../indexes");
const logger = require("../../utils/logger");

const run = async ({ sync = false } = {}) => {
  await connectDatabase();
  const results = await createCoreIndexes({ sync });
  return results;
};

if (require.main === module) {
  run({
    sync: process.argv.includes("--sync")
  })
    .then((results) => {
      logger.info("Index migration completed", { results });
      return disconnectDatabase();
    })
    .then(() => {
      process.exit(0);
    })
    .catch(async (error) => {
      logger.error("Index migration failed", {
        message: error.message,
        stack: error.stack
      });
      await disconnectDatabase().catch(() => {});
      process.exit(1);
    });
}

module.exports = run;

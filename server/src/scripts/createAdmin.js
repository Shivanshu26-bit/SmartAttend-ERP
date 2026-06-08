const { connectDatabase, disconnectDatabase } = require("../config/database");
const seedAdmin = require("../database/seeders/seedAdmin");
const logger = require("../utils/logger");

const parseArgs = (argv) =>
  argv.reduce((acc, arg) => {
    const [key, ...valueParts] = arg.replace(/^--/, "").split("=");
    if (!key || valueParts.length === 0) {
      return acc;
    }

    acc[key] = valueParts.join("=");
    return acc;
  }, {});

const run = async () => {
  const args = parseArgs(process.argv.slice(2));

  await connectDatabase();

  const result = await seedAdmin({
    email: args.email,
    password: args.password,
    firstName: args.firstName,
    lastName: args.lastName,
    universityId: args.universityId
  });

  logger.info("Create admin script completed", {
    created: result.created,
    userId: result.user._id,
    email: result.user.email,
    generatedPassword: result.generatedPassword
      ? "A password was generated and printed to stdout"
      : "No generated password"
  });

  if (result.generatedPassword) {
    process.stdout.write(`Generated admin password: ${result.generatedPassword}\n`);
  }

  await disconnectDatabase();
};

if (require.main === module) {
  run().catch(async (error) => {
    logger.error("Create admin script failed", {
      message: error.message,
      stack: error.stack
    });
    await disconnectDatabase().catch(() => {});
    process.exit(1);
  });
}

module.exports = run;

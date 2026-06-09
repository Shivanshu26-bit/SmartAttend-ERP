const env = require("../config/env");

console.log("Environment variables verified successfully:");
console.log(`- NODE_ENV: ${env.nodeEnv}`);
console.log(`- PORT: ${env.port}`);
console.log(`- MONGODB_URI: ${env.mongo.uri}`);
console.log(`- MONGODB_DB_NAME: ${env.mongo.dbName}`);

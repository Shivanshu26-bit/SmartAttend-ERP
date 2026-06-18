const { connectDatabase, disconnectDatabase } = require("./src/config/database");
const User = require("./src/models/User.model");
const FaceProfile = require("./src/models/FaceProfile.model");
const FaceEnrollment = require("./src/models/FaceEnrollment.model");
const AttendanceRecord = require("./src/models/AttendanceRecord.model");
const AttendanceSession = require("./src/models/AttendanceSession.model");

async function getSamples() {
  console.log("Connecting...");
  await connectDatabase();
  console.log("Connected.");

  console.log("\n--- USER SAMPLE ---");
  const user = await User.findOne({});
  console.log(JSON.stringify(user, null, 2));

  console.log("\n--- FACE PROFILE SAMPLE ---");
  const faceProfile = await FaceProfile.findOne({});
  console.log(JSON.stringify(faceProfile, null, 2));

  console.log("\n--- FACE ENROLLMENT SAMPLE ---");
  const faceEnrollment = await FaceEnrollment.findOne({});
  console.log(JSON.stringify(faceEnrollment, null, 2));

  console.log("\n--- ATTENDANCE RECORD SAMPLE ---");
  const record = await AttendanceRecord.findOne({});
  console.log(JSON.stringify(record, null, 2));

  console.log("\n--- ATTENDANCE SESSION SAMPLE ---");
  const sess = await AttendanceSession.findOne({});
  console.log(JSON.stringify(sess, null, 2));

  await disconnectDatabase();
}

getSamples().catch(console.error);

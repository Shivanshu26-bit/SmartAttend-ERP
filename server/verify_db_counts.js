const { connectDatabase, disconnectDatabase } = require("./src/config/database");
const User = require("./src/models/User.model");
const FaceProfile = require("./src/models/FaceProfile.model");
const FaceEnrollment = require("./src/models/FaceEnrollment.model");
const AttendanceRecord = require("./src/models/AttendanceRecord.model");

async function checkCounts() {
  console.log("Connecting to Database...");
  await connectDatabase();
  console.log("Connected.");

  const counts = {
    Users: await User.countDocuments({}),
    FaceProfiles: await FaceProfile.countDocuments({}),
    FaceEnrollments: await FaceEnrollment.countDocuments({}),
    AttendanceRecords: await AttendanceRecord.countDocuments({})
  };

  console.log("\nDATABASE DATA COUNTS:");
  console.log(JSON.stringify(counts, null, 2));

  await disconnectDatabase();
}

checkCounts().catch(err => {
  console.error("Verification failed:", err);
  process.exit(1);
});

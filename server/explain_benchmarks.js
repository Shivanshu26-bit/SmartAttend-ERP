const mongoose = require("mongoose");
const dns = require("dns");
const env = require("./src/config/env");

dns.setServers(["8.8.8.8", "8.8.4.4"]);

async function run() {
  console.log("Connecting to database...");
  await mongoose.connect(env.mongo.uri);
  console.log("Connected.");

  const db = mongoose.connection.db;

  // 1. Fetch exact indexes on AttendanceRecord and Gradebook
  console.log("\n=== 1. MongoDB Indexes on AttendanceRecords ===");
  const attCol = db.collection("attendancerecords");
  const attIndexes = await attCol.indexes();
  console.log(JSON.stringify(attIndexes, null, 2));

  console.log("\n=== 2. MongoDB Indexes on Gradebooks ===");
  const gbCol = db.collection("gradebooks");
  const gbIndexes = await gbCol.indexes();
  console.log(JSON.stringify(gbIndexes, null, 2));

  // 2. run explain on AttendanceRecord queries
  console.log("\n=== 3. Query Explain Plan: AttendanceRecord by Student & Status ===");
  // Let's find a valid student ID to query
  const studentDoc = await db.collection("students").findOne({});
  const studentId = studentDoc ? studentDoc._id : new mongoose.Types.ObjectId();

  const explain1 = await attCol.find({
    student: studentId,
    status: "PRESENT",
    recordedAt: { $lte: new Date() }
  }).sort({ recordedAt: -1 }).explain("executionStats");
  
  console.log(JSON.stringify(explain1.queryPlanner, null, 2));
  console.log("Execution Stats:");
  console.log(JSON.stringify(explain1.executionStats, null, 2));

  // 3. run explain on AttendanceRecord by Session & Status
  console.log("\n=== 4. Query Explain Plan: AttendanceRecord by Session & Status ===");
  const sessionDoc = await db.collection("attendancesessions").findOne({});
  const sessionId = sessionDoc ? sessionDoc._id : new mongoose.Types.ObjectId();

  const explain2 = await attCol.find({
    attendanceSession: sessionId,
    status: "PRESENT"
  }).explain("executionStats");

  console.log(JSON.stringify(explain2.queryPlanner, null, 2));
  console.log("Execution Stats:");
  console.log(JSON.stringify(explain2.executionStats, null, 2));

  // 4. Index Usage Stats (aggregate $indexStats)
  console.log("\n=== 5. Index Usage Stats on AttendanceRecords ===");
  const attIndexStats = await attCol.aggregate([{ $indexStats: {} }]).toArray();
  console.log(JSON.stringify(attIndexStats, null, 2));

  console.log("\n=== 6. Index Usage Stats on Gradebooks ===");
  const gbIndexStats = await gbCol.aggregate([{ $indexStats: {} }]).toArray();
  console.log(JSON.stringify(gbIndexStats, null, 2));

  await mongoose.disconnect();
  console.log("Done!");
}

run().catch(console.error);

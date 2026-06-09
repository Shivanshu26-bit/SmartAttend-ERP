const mongoose = require("mongoose");
const dns = require("dns");
const env = require("./src/config/env");

dns.setServers(["8.8.8.8", "8.8.4.4"]);

async function run() {
  await mongoose.connect(env.mongo.uri);
  const db = mongoose.connection.db;
  const attCol = db.collection("attendancerecords");

  const studentDoc = await db.collection("students").findOne({});
  const studentId = studentDoc ? studentDoc._id : new mongoose.Types.ObjectId();

  const explain1 = await attCol.find({
    student: studentId,
    status: "PRESENT",
    recordedAt: { $lte: new Date() }
  }).sort({ recordedAt: -1 }).explain("executionStats");
  
  console.log("=== winningPlan ===");
  console.log(JSON.stringify(explain1.queryPlanner.winningPlan, null, 2));
  console.log("=== executionStats ===");
  console.log(JSON.stringify(explain1.executionStats, null, 2));

  await mongoose.disconnect();
}

run().catch(console.error);

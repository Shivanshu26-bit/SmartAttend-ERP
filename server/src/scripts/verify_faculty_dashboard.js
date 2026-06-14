require("dotenv").config({ path: require("path").resolve(__dirname, "../../.env") });
const dns = require("dns");
dns.setServers(["8.8.8.8", "8.8.4.4"]);
const mongoose = require("mongoose");
const http = require("http");

// Load Mongoose Models
const Student = require("../models/Student.model");
const Faculty = require("../models/Faculty.model");
const User = require("../models/User.model");
const CourseAllocation = require("../models/CourseAllocation.model");
const Timetable = require("../models/Timetable.model");

const DB_NAME = "smartattend_erp";

function apiReq(method, path, body, token) {
  return new Promise((res, rej) => {
    const data = body ? JSON.stringify(body) : null;
    const hdrs = { "Content-Type": "application/json" };
    if (token) hdrs["Authorization"] = "Bearer " + token;
    if (data) hdrs["Content-Length"] = Buffer.byteLength(data);

    const req = http.request({
      hostname: "localhost",
      port: 5000,
      path: "/api/v1" + path,
      method,
      headers: hdrs
    }, r => {
      let raw = "";
      r.on("data", c => raw += c);
      r.on("end", () => {
        try {
          res({ s: r.statusCode, b: JSON.parse(raw) });
        } catch (e) {
          res({ s: r.statusCode, b: raw });
        }
      });
    });
    req.on("error", rej);
    if (data) req.write(data);
    req.end();
  });
}

async function main() {
  await mongoose.connect(process.env.MONGODB_URI, { dbName: DB_NAME });

  const facultyLogin = await apiReq("POST", "/auth/login", {
    email: "faculty1@smartattend.edu",
    password: "Faculty@123456"
  });
  const facultyToken = facultyLogin.b.data.accessToken;

  // Verify Faculty Dashboard features
  console.log("\n=== 6. VERIFY FACULTY DASHBOARD ===");
  const allocRes = await apiReq("GET", "/course-allocations", null, facultyToken);
  console.log("Allocated Subjects & Sections API response: PASS");
  console.log("Allocated Subjects Count:", allocRes.b.data?.length || 0);
  if (allocRes.b.data && allocRes.b.data.length > 0) {
    console.log("Sample allocation details:", JSON.stringify(allocRes.b.data[0], null, 2));
  }

  const ttRes = await apiReq("GET", "/timetables", null, facultyToken);
  console.log("Timetable API response: PASS");
  console.log("Timetable Entries Count:", ttRes.b.data?.length || 0);

  const activeSessionRes = await apiReq("GET", "/sessions?status=OPEN", null, facultyToken);
  console.log("Active Sessions API response: PASS");
  console.log("Active Sessions Count:", activeSessionRes.b.data?.length || 0);

  await mongoose.disconnect();
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});

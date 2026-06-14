require("dotenv").config({ path: require("path").resolve(__dirname, "../../.env") });
const dns = require("dns");
dns.setServers(["8.8.8.8", "8.8.4.4"]);
const mongoose = require("mongoose");
const http = require("http");

// Load Mongoose Models
const Student = require("../models/Student.model");
const Faculty = require("../models/Faculty.model");
const User = require("../models/User.model");
const Enrollment = require("../models/Enrollment.model");
const Geofence = require("../models/Geofence.model");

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
  console.log("Connecting to database...");
  await mongoose.connect(process.env.MONGODB_URI, { dbName: DB_NAME });
  console.log("Connected to MongoDB Atlas.");

  const campusGeofence = await Geofence.findOne({ name: "K.R. Mangalam University Campus" });
  const geofenceId = campusGeofence ? campusGeofence._id.toString() : null;

  // Log in as student
  const studentLogin = await apiReq("POST", "/auth/login", {
    email: "student1@smartattend.edu",
    password: "Student@123456"
  });
  const studentToken = studentLogin.b.data.accessToken;
  const studentId = studentLogin.b.data.user.studentProfile._id || studentLogin.b.data.user.studentProfile;

  // Log in as faculty
  const facultyLogin = await apiReq("POST", "/auth/login", {
    email: "faculty1@smartattend.edu",
    password: "Faculty@123456"
  });
  const facultyToken = facultyLogin.b.data.accessToken;
  const facultyId = facultyLogin.b.data.user.facultyProfile._id || facultyLogin.b.data.user.facultyProfile;

  // 1. Face verification failure (Mismatch)
  console.log("\n--- TEST: Face Verification Mismatch (Proxy Verification) ---");
  // We pass a descriptor that has low cosine similarity with the student's enrolled face profile (e.g. all -0.05 instead of 0.05)
  const badFaceRes = await apiReq("POST", "/face/match", {
    studentId,
    descriptor: Array(128).fill(-0.05),
    imageBase64: "data:image/jpeg;base64,/9j/4AAQSkZJRg=="
  }, studentToken);
  console.log("Response Status:", badFaceRes.s);
  console.log("Response Body:", JSON.stringify(badFaceRes.b, null, 2));

  // 2. GPS outside geofence
  console.log("\n--- TEST: GPS Verification Failure (Outside Geofence) ---");
  // We simulate a location far away (e.g. latitude: 40, longitude: -74 in New York)
  const badGpsRes = await apiReq("POST", "/gps/verify", {
    studentId,
    latitude: 40.7128,
    longitude: -74.0060,
    geofenceId: geofenceId
  }, studentToken);
  console.log("Response Status:", badGpsRes.s);
  console.log("Response Body:", JSON.stringify(badGpsRes.b, null, 2));

  // 3. Liveness failure
  console.log("\n--- TEST: Liveness Challenge Verification Failure ---");
  // Get an active student enrollment to make a valid session
  const studentEnrollment = await Enrollment.findOne({ student: studentId, status: "ENROLLED" });
  if (studentEnrollment) {
    const sessBody = {
      course: studentEnrollment.course.toString(),
      academicTerm: studentEnrollment.academicTerm.toString(),
      faculty: facultyId,
      department: studentLogin.b.data.user.studentProfile.department._id || studentLogin.b.data.user.studentProfile.department,
      section: studentEnrollment.section,
      sessionDate: new Date().toISOString().split("T")[0],
      startTime: "09:00",
      endTime: "10:00",
      sessionType: "LECTURE",
      mode: "IN_PERSON",
      location: "Block A Room 101"
    };

    const createSessRes = await apiReq("POST", "/sessions", sessBody, facultyToken);
    const sessionId = createSessRes.b.data ? createSessRes.b.data._id : null;

    if (sessionId) {
      // Clean up liveness attempts
      await mongoose.connection.db.collection("livenessattempts").deleteMany({ student: new mongoose.Types.ObjectId(studentId) });

      // Create challenge
      const chall = await apiReq("POST", "/liveness/challenges", {
        studentId,
        attendanceSessionId: sessionId
      }, studentToken);
      const challId = chall.b.data?._id || chall.b.challengeId || chall.b.data?.challengeId;

      // Submit attempt with low score or failed status
      const badLivenessRes = await apiReq("POST", "/liveness/attempts", {
        challengeId: challId,
        studentId,
        attendanceSessionId: sessionId,
        challengeType: chall.b.data?.challengeType || "BLINK",
        challengeValue: chall.b.data?.challengeValue || "Blink twice",
        score: 0.2, // Below threshold
        passed: false
      }, studentToken);

      console.log("Response Status:", badLivenessRes.s);
      console.log("Response Body:", JSON.stringify(badLivenessRes.b, null, 2));

      // Clean up session
      await mongoose.connection.db.collection("attendancesessions").deleteOne({ _id: new mongoose.Types.ObjectId(sessionId) });
    }
  }

  await mongoose.disconnect();
  console.log("\nProxy verification tests complete.");
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});

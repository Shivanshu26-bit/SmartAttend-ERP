require("dotenv").config({ path: require("path").resolve(__dirname, "../../.env") });
const dns = require("dns");
dns.setServers(["8.8.8.8", "8.8.4.4"]);
const mongoose = require("mongoose");
const http = require("http");

// Import Mongoose Models for clean schema querying
const Student = require("../models/Student.model");
const Faculty = require("../models/Faculty.model");
const User = require("../models/User.model");
const Program = require("../models/Program.model");
const CourseAllocation = require("../models/CourseAllocation.model");
const Timetable = require("../models/Timetable.model");
const Course = require("../models/Course.model");
const AcademicTerm = require("../models/AcademicTerm.model");
const Department = require("../models/Department.model");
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
  console.log("=== CONNECTING TO MONGOOSE ===");
  await mongoose.connect(process.env.MONGODB_URI, { dbName: DB_NAME });
  console.log("Connected to MongoDB Atlas.\n");

  // Load Seeded Geofence
  const campusGeofence = await Geofence.findOne({ name: "K.R. Mangalam University Campus" });
  const geofenceId = campusGeofence ? campusGeofence._id.toString() : null;
  console.log(`Seeded Geofence Loaded: ${campusGeofence?.name || "N/A"} | ID: ${geofenceId}\n`);

  // ----------------------------------------------------
  // 5. Verify Logins
  // ----------------------------------------------------
  console.log("=== 5. VERIFY LOGINS ===");
  const creds = [
    { role: "ADMIN", email: "admin@smartattend.edu", pass: "Admin@123456" },
    { role: "FACULTY", email: "faculty1@smartattend.edu", pass: "Faculty@123456" },
    { role: "STUDENT", email: "student1@smartattend.edu", pass: "Student@123456" },
    { role: "PARENT", email: "parent@smartattend.edu", pass: "Parent@123456" }
  ];

  const tokens = {};
  for (const c of creds) {
    try {
      const res = await apiReq("POST", "/auth/login", { email: c.email, password: c.pass });
      const status = res.s === 200 && res.b.success ? "PASS" : "FAIL";
      console.log(`Role: ${c.role} -> ${status}`);
      console.log("API Response:", JSON.stringify(res.b, null, 2));
      console.log("-".repeat(50));
      if (status === "PASS") {
        tokens[c.role] = res.b.data.accessToken;
      }
    } catch (err) {
      console.log(`Role: ${c.role} -> FAIL (Error: ${err.message})`);
      console.log("-".repeat(50));
    }
  }

  // ----------------------------------------------------
  // 6. Verify Student Portal
  // ----------------------------------------------------
  console.log("\n=== 6. VERIFY STUDENT PORTAL ===");
  const studentProfile = await Student.findOne()
    .populate("user")
    .populate("department")
    .populate("program");

  if (studentProfile) {
    const studentName = `${studentProfile.user.firstName} ${studentProfile.user.lastName}`;
    const deptName = studentProfile.department?.name || "N/A";
    const progName = studentProfile.program?.name || "N/A";

    // Subjects returned via API (student role scoped)
    const enrollRes = await apiReq("GET", "/enrollments", null, tokens["STUDENT"]);
    const enrollments = enrollRes.b.data || [];
    const subjects = enrollments.map(e => e.course?.title || e.course);

    // Timetable entries count (student role scoped)
    const ttRes = await apiReq("GET", "/timetables", null, tokens["STUDENT"]);
    const ttCount = Array.isArray(ttRes.b.data) ? ttRes.b.data.length : 0;

    console.log(`* Student name: ${studentName}`);
    console.log(`* Department:   ${deptName}`);
    console.log(`* Program:      ${progName}`);
    console.log(`* Subjects returned (${subjects.length}):`, subjects);
    console.log(`* Timetable entries count: ${ttCount}`);
  } else {
    console.log("Student profile not found.");
  }

  // ----------------------------------------------------
  // 7. Verify Faculty Portal
  // ----------------------------------------------------
  console.log("\n=== 7. VERIFY FACULTY PORTAL ===");
  const facultyProfile = await Faculty.findOne()
    .populate("user")
    .populate("department");

  if (facultyProfile) {
    const facName = `${facultyProfile.user.firstName} ${facultyProfile.user.lastName}`;
    const deptName = facultyProfile.department?.name || "N/A";

    // Assigned subjects / allocated courses (faculty role scoped)
    const allocRes = await apiReq("GET", "/course-allocations", null, tokens["FACULTY"]);
    const allocations = allocRes.b.data || [];
    const assignedSubjects = allocations.map(a => `${a.course?.title || a.course} (Section: ${a.section})`);

    // Timetable entries count (faculty role scoped)
    const ttRes = await apiReq("GET", "/timetables", null, tokens["FACULTY"]);
    const ttCount = Array.isArray(ttRes.b.data) ? ttRes.b.data.length : 0;

    console.log(`* Faculty name: ${facName}`);
    console.log(`* Department:   ${deptName}`);
    console.log(`* Assigned subjects (${assignedSubjects.length}):`, assignedSubjects);
    console.log(`* Timetable entries count: ${ttCount}`);
  } else {
    console.log("Faculty profile not found.");
  }

  // ----------------------------------------------------
  // 8. Verify Smart Attendance
  // ----------------------------------------------------
  console.log("\n=== 8. VERIFY SMART ATTENDANCE ===");
  const activeStudent = await Student.findOne({ rollNumber: "KRM-STU-2026-1001" });
  const studentId = activeStudent._id.toString();

  // Face Enrollment
  const faceDescriptor = Array(128).fill(0.05);
  console.log("-> 8.1 Face Enrollment API response (POST /face/profiles):");
  const enrollFaceRes = await apiReq("POST", "/face/profiles", {
    ownerModel: "Student",
    ownerId: studentId,
    descriptor: faceDescriptor
  }, tokens["ADMIN"]);
  console.log(JSON.stringify(enrollFaceRes.b, null, 2));

  // Face Verification Match
  console.log("-> 8.2 Face Verification Match API response (POST /face/match):");
  const verifyFaceRes = await apiReq("POST", "/face/match", {
    studentId,
    imageBase64: "data:image/jpeg;base64,/9j/4AAQSkZJRg=="
  }, tokens["STUDENT"]);
  console.log(JSON.stringify(verifyFaceRes.b, null, 2));

  // Clean up liveness attempts for this student to reset livenessMaxAttempts count check
  await mongoose.connection.db.collection("livenessattempts").deleteMany({ student: activeStudent._id });

  // Resolve Student's actual active enrollment to create a session they are enrolled in
  const studentEnrollment = await Enrollment.findOne({ student: activeStudent._id, status: "ENROLLED" });
  if (studentEnrollment) {
    const sessBody = {
      course: studentEnrollment.course.toString(),
      academicTerm: studentEnrollment.academicTerm.toString(),
      faculty: facultyProfile._id.toString(),
      department: activeStudent.department.toString(),
      section: studentEnrollment.section,
      sessionDate: new Date().toISOString().split("T")[0],
      startTime: "09:00",
      endTime: "10:00",
      sessionType: "LECTURE",
      mode: "IN_PERSON",
      location: "Block A Room 101"
    };

    const createSessRes = await apiReq("POST", "/sessions", sessBody, tokens["FACULTY"]);
    const sessionId = createSessRes.b.data ? createSessRes.b.data._id : null;

    if (sessionId) {
      console.log(`\nCreated session ${sessionId} with SCHEDULED status. Opening session now...`);
      const openRes = await apiReq("POST", `/sessions/${sessionId}/open`, null, tokens["FACULTY"]);
      console.log("Open Session status response:", JSON.stringify(openRes.b, null, 2));

      // Liveness Challenge Creation
      console.log("\n-> 8.3 Liveness Challenge Creation API response (POST /liveness/challenges):");
      const createChallengeRes = await apiReq("POST", "/liveness/challenges", {
        studentId,
        attendanceSessionId: sessionId
      }, tokens["STUDENT"]);
      console.log(JSON.stringify(createChallengeRes.b, null, 2));

      // Get a liveness attempt ID
      const cObj = createChallengeRes.b.data || createChallengeRes.b;
      const livenessAttemptRes = await apiReq("POST", "/liveness/attempts", {
        challengeId: cObj._id || cObj.challengeId,
        studentId,
        attendanceSessionId: sessionId,
        challengeType: cObj.challengeType || "BLINK",
        challengeValue: cObj.challengeValue || "Blink twice",
        score: 0.95,
        passed: true
      }, tokens["STUDENT"]);
      console.log("Liveness attempt recording response:", JSON.stringify(livenessAttemptRes.b, null, 2));
      
      const attemptId = livenessAttemptRes.b.data ? livenessAttemptRes.b.data._id : null;

      // GPS & Geofence Verification
      console.log("\n-> 8.4 GPS & Geofence Verification API response (POST /gps/verify):");
      const gpsRes = await apiReq("POST", "/gps/verify", {
        studentId,
        latitude: 28.3664,
        longitude: 77.0612,
        geofenceId: geofenceId,
        attendanceSessionId: sessionId
      }, tokens["STUDENT"]);
      console.log(JSON.stringify(gpsRes.b, null, 2));

      // Attendance Marking
      console.log("\n-> 8.5 Attendance Marking (create record) API response (POST /attendance/records):");
      const markBody = {
        sessionId: sessionId,
        records: [{
          student: studentId,
          verification: {
            descriptor: faceDescriptor,
            latitude: 28.3664,
            longitude: 77.0612,
            geofenceId: geofenceId,
            livenessAttemptId: attemptId
          }
        }]
      };

      const markRes = await apiReq("POST", "/attendance/records", markBody, tokens["STUDENT"]);
      console.log(JSON.stringify(markRes.b, null, 2));

      // Clean up created session
      await mongoose.connection.db.collection("attendancesessions").deleteOne({ _id: new mongoose.Types.ObjectId(sessionId) });
      console.log("Cleaned up created session.");
    } else {
      console.log("Could not create active session to verify attendance pipeline. Response:", createSessRes.b);
    }
  } else {
    console.log("Active student enrollment not found; skipping session creation flow.");
  }

  // ----------------------------------------------------
  // 9. Verify Analytics
  // ----------------------------------------------------
  console.log("\n=== 9. VERIFY ANALYTICS ===");
  const statsRes = await apiReq("GET", "/analytics/dashboard-stats", null, tokens["ADMIN"]);
  console.log(JSON.stringify(statsRes.b, null, 2));

  // ----------------------------------------------------
  // 10. Verify Course Allocation
  // ----------------------------------------------------
  console.log("\n=== 10. VERIFY COURSE ALLOCATIONS ===");
  const allocations = await CourseAllocation.find()
    .populate({ path: "faculty", populate: { path: "user" } })
    .populate("course")
    .limit(10)
    .lean();

  allocations.forEach(a => {
    const fName = a.faculty?.user ? `${a.faculty.user.firstName} ${a.faculty.user.lastName}` : "N/A";
    const cName = a.course?.title || "N/A";
    console.log(`Faculty: ${fName.padEnd(25)} | Subject: ${cName.padEnd(30)} | Section: ${a.section}`);
  });

  // ----------------------------------------------------
  // 11. Verify Timetable
  // ----------------------------------------------------
  console.log("\n=== 11. VERIFY TIMETABLE ===");
  const ttList = await Timetable.find()
    .populate("course")
    .limit(5)
    .lean();

  ttList.forEach(t => {
    const cName = t.course?.title || "N/A";
    console.log(`Course: ${cName.padEnd(30)} | Day: ${t.dayOfWeek.padEnd(10)} | Time: ${t.startTime}-${t.endTime} | Room: ${t.room}`);
  });

  await mongoose.disconnect();
  console.log("\n=== VERIFICATION COMPLETE ===");
}

main().catch(err => {
  console.error("Verification script failed:", err);
  process.exit(1);
});

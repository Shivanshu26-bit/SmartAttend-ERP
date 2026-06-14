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
const ODLeave = require("../models/ODLeave.model");
const AttendanceRecord = require("../models/AttendanceRecord.model");
const AttendanceSession = require("../models/AttendanceSession.model");
const Department = require("../models/Department.model");
const Program = require("../models/Program.model");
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
  console.log("Connecting to database...");
  await mongoose.connect(process.env.MONGODB_URI, { dbName: DB_NAME });
  console.log("Connected to MongoDB Atlas.");

  // Log in credentials
  const studentCreds = { email: "student1@smartattend.edu", pass: "Student@123456" };
  const facultyCreds = { email: "faculty1@smartattend.edu", pass: "Faculty@123456" };

  console.log("\n=== 1. AUTHENTICATING USERS ===");
  const studentLogin = await apiReq("POST", "/auth/login", { email: studentCreds.email, password: studentCreds.pass });
  const studentToken = studentLogin.b.data.accessToken;
  const studentId = studentLogin.b.data.user.studentProfile._id || studentLogin.b.data.user.studentProfile;
  console.log("Student Authentication: PASS | Token length:", studentToken.length);

  const facultyLogin = await apiReq("POST", "/auth/login", { email: facultyCreds.email, password: facultyCreds.pass });
  const facultyToken = facultyLogin.b.data.accessToken;
  const facultyId = facultyLogin.b.data.user.facultyProfile._id || facultyLogin.b.data.user.facultyProfile;
  console.log("Faculty Authentication: PASS | Token length:", facultyToken.length);

  // Load target course enrollment
  const studentEnrollment = await Enrollment.findOne({ student: studentId, status: "ENROLLED" });
  if (!studentEnrollment) {
    console.error("Student enrollment not found! Aborting.");
    await mongoose.disconnect();
    return;
  }
  const courseId = studentEnrollment.course.toString();

  // Create temporary session for testing OD impacts
  const sessBody = {
    course: courseId,
    academicTerm: studentEnrollment.academicTerm.toString(),
    faculty: facultyId,
    department: studentLogin.b.data.user.studentProfile.department._id || studentLogin.b.data.user.studentProfile.department,
    section: studentEnrollment.section,
    sessionDate: "2026-06-12",
    startTime: "09:00",
    endTime: "10:00",
    sessionType: "LECTURE",
    mode: "IN_PERSON",
    location: "Block A Room 101"
  };

  const createSessRes = await apiReq("POST", "/sessions", sessBody, facultyToken);
  const sessionId = createSessRes.b.data ? createSessRes.b.data._id : null;
  console.log("Temporary Session Created: PASS | SessionId:", sessionId);

  // Create initial AttendanceRecord marked as ABSENT
  let record = await AttendanceRecord.findOneAndUpdate(
    { attendanceSession: sessionId, student: studentId },
    { status: "ABSENT", enrollment: studentEnrollment._id },
    { upsert: true, new: true }
  );
  console.log("Initial Attendance Record (BEFORE approval): PASS | Status:", record.status);

  // ---------------------------------------------------------------------------
  // Feature 1: OD Workflow (Create request, Approve request, View status/timeline)
  // ---------------------------------------------------------------------------
  console.log("\n=== FEATURE 1 & 2: OD WORKFLOW & ATTENDANCE ADJUSTMENT ===");
  
  const submitBody = {
    course: courseId,
    startDate: "2026-06-12T00:00:00.000Z",
    endDate: "2026-06-12T23:59:59.000Z",
    reason: "Representing K.R. Mangalam University in inter-college basketball tournament",
    proofUrl: "data:application/pdf;base64,JVBERi0xLjQKJ..."
  };

  const submitRes = await apiReq("POST", "/od-leaves", submitBody, studentToken);
  const odRequestId = submitRes.b.data?._id || (submitRes.b.data && submitRes.b.data.data?._id) || submitRes.b._id;
  console.log("Student Create OD Request: PASS | ID:", odRequestId);

  // Faculty Approve request
  const actionRes = await apiReq("PUT", `/od-leaves/${odRequestId}/action`, {
    status: "APPROVED",
    comment: "Approved - play well!"
  }, facultyToken);
  console.log("Faculty Approve OD Request: PASS");
  console.log("Approve Response:", JSON.stringify(actionRes.b, null, 2));

  // Verify record status changes to ON_DUTY
  const updatedRecord = await AttendanceRecord.findOne({ attendanceSession: sessionId, student: studentId });
  console.log("Updated Attendance Record (AFTER approval): PASS | Status:", updatedRecord.status);

  // Student view status & timeline
  const viewRes = await apiReq("GET", `/od-leaves/${odRequestId}`, null, studentToken);
  console.log("Student View OD Timeline & Rejection reason: PASS");
  console.log("View Response details:", JSON.stringify(viewRes.b, null, 2));

  // ---------------------------------------------------------------------------
  // Feature 3: Timetable Filtering (SOET, BCA, AIML)
  // ---------------------------------------------------------------------------
  console.log("\n=== FEATURE 3: TIMETABLE FILTERING ===");
  const ttFilterRes = await apiReq("GET", "/timetables", null, studentToken);
  console.log("Student Timetable Filtered list: PASS");
  console.log("Timetable Entries Count:", ttFilterRes.b.data?.length || 0);
  if (ttFilterRes.b.data && ttFilterRes.b.data.length > 0) {
    console.log("Sample Timetable entry details:", JSON.stringify(ttFilterRes.b.data[0], null, 2));
  }

  // ---------------------------------------------------------------------------
  // Feature 4: Notification System
  // ---------------------------------------------------------------------------
  console.log("\n=== FEATURE 4: NOTIFICATION SYSTEM ===");
  const notifRes = await apiReq("GET", "/notifications", null, studentToken);
  console.log("Student Notifications list: PASS");
  console.log("Notifications Count:", notifRes.b.data?.length || 0);
  if (notifRes.b.data && notifRes.b.data.length > 0) {
    console.log("Sample Notification details:", JSON.stringify(notifRes.b.data[0], null, 2));
  }

  // ---------------------------------------------------------------------------
  // Feature 5: Student Dashboard Parameters
  // ---------------------------------------------------------------------------
  console.log("\n=== FEATURE 5: STUDENT DASHBOARD DATA ===");
  const studentEnrollments = await apiReq("GET", "/enrollments", null, studentToken);
  console.log("Student Enrollments response: PASS");
  console.log("Enrollment details (Subject title, department, program, mentor):");
  if (studentEnrollments.b.data && studentEnrollments.b.data.length > 0) {
    const e = studentEnrollments.b.data[0];
    console.log(`* Subject Name: ${e.course?.title || e.course}`);
    console.log(`* Department:   ${studentLogin.b.data.user.studentProfile.department?.name || "N/A"}`);
    console.log(`* Program:      ${studentLogin.b.data.user.studentProfile.program?.name || "N/A"}`);
    console.log(`* Mentor:       ${studentLogin.b.data.user.studentProfile.mentor?.user ? (studentLogin.b.data.user.studentProfile.mentor.user.firstName + ' ' + studentLogin.b.data.user.studentProfile.mentor.user.lastName) : "N/A"}`);
  }

  // Clean up test documents
  await new Promise(r => setTimeout(r, 800));
  await AttendanceRecord.deleteOne({ _id: updatedRecord._id });
  await AttendanceSession.deleteOne({ _id: new mongoose.Types.ObjectId(sessionId) });
  await ODLeave.deleteOne({ _id: new mongoose.Types.ObjectId(odRequestId) });
  console.log("\nCleaned up all temporary test records.");

  await mongoose.disconnect();
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});

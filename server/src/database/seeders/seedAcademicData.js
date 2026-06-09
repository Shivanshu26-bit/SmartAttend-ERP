/**
 * seedAcademicData.js
 * Seeds Departments, Courses, Faculty User + Profile, and Academic Terms
 * for local development and timetable CRUD testing.
 *
 * Usage: node src/database/seeders/seedAcademicData.js
 */

"use strict";

const { connectDatabase, disconnectDatabase } = require("../../config/database");
const Department = require("../../models/Department.model");
const Course = require("../../models/Course.model");
const Faculty = require("../../models/Faculty.model");
const User = require("../../models/User.model");
const AcademicTerm = require("../../models/AcademicTerm.model");
const bcrypt = require("bcryptjs");

async function main() {
  console.log("🔗 Connecting to MongoDB...");
  await connectDatabase();
  console.log("✅ Connected.");

  // ─────────────────────────────────────────────
  // 1. Departments
  // ─────────────────────────────────────────────
  console.log("\n🏛️  Seeding Departments...");
  const deptDefs = [
    { code: "CSE", name: "Computer Science and Engineering", shortName: "CSE" },
    { code: "ECE", name: "Electronics and Communication Engineering", shortName: "ECE" },
    { code: "MECH", name: "Mechanical Engineering", shortName: "MECH" },
    { code: "MBA", name: "Master of Business Administration", shortName: "MBA" },
  ];

  const createdDepts = [];
  for (const def of deptDefs) {
    let dept = await Department.findOne({ code: def.code, isDeleted: false });
    if (!dept) {
      dept = await Department.create({ ...def, status: "ACTIVE" });
      console.log(`  ✔  Created department: ${dept.code}`);
    } else {
      console.log(`  ⏭  Department exists: ${dept.code}`);
    }
    createdDepts.push(dept);
  }

  // ─────────────────────────────────────────────
  // 2. Courses
  // ─────────────────────────────────────────────
  console.log("\n📚 Seeding Courses...");
  const cseId = createdDepts.find((d) => d.code === "CSE")._id;
  const eceId = createdDepts.find((d) => d.code === "ECE")._id;

  const courseDefs = [
    { code: "CS101", title: "Introduction to Programming", department: cseId, credits: 4, courseType: "CORE" },
    { code: "CS201", title: "Data Structures and Algorithms", department: cseId, credits: 4, courseType: "CORE" },
    { code: "CS301", title: "Database Management Systems", department: cseId, credits: 3, courseType: "CORE" },
    { code: "CS401", title: "Operating Systems", department: cseId, credits: 3, courseType: "CORE" },
    { code: "EC101", title: "Basic Electronics", department: eceId, credits: 4, courseType: "CORE" },
    { code: "EC201", title: "Digital Circuits", department: eceId, credits: 3, courseType: "CORE" },
  ];

  const createdCourses = [];
  for (const def of courseDefs) {
    let course = await Course.findOne({ department: def.department, code: def.code, isDeleted: false });
    if (!course) {
      course = await Course.create({
        ...def,
        weeklyHours: { lecture: 3, tutorial: 1, practical: 0, total: 4 },
      });
      console.log(`  ✔  Created course: ${course.code} - ${course.title}`);
    } else {
      console.log(`  ⏭  Course exists: ${course.code}`);
    }
    createdCourses.push(course);
  }

  // ─────────────────────────────────────────────
  // 3. Faculty User + Faculty Profile
  // ─────────────────────────────────────────────
  console.log("\n👩‍🏫 Seeding Faculty...");
  const facultyUserDefs = [
    {
      email: "faculty1@smartattend.edu",
      firstName: "Ananya",
      lastName: "Sharma",
      employeeId: "FAC001",
      department: cseId,
      designation: "ASSISTANT_PROFESSOR",
    },
    {
      email: "faculty2@smartattend.edu",
      firstName: "Rahul",
      lastName: "Verma",
      employeeId: "FAC002",
      department: cseId,
      designation: "ASSOCIATE_PROFESSOR",
    },
    {
      email: "faculty3@smartattend.edu",
      firstName: "Priya",
      lastName: "Nair",
      employeeId: "FAC003",
      department: eceId,
      designation: "LECTURER",
    },
  ];

  const passwordHash = await bcrypt.hash("Faculty@123456", 10);
  const createdFaculties = [];

  for (const def of facultyUserDefs) {
    // Create or find user
    let user = await User.findOne({ email: def.email, isDeleted: false });
    if (!user) {
      user = await User.create({
        email: def.email,
        passwordHash,
        firstName: def.firstName,
        lastName: def.lastName,
        role: "FACULTY",
        status: "ACTIVE",
        emailVerifiedAt: new Date(),
        universityId: def.employeeId,
      });
      console.log(`  ✔  Created user: ${user.email}`);
    } else {
      console.log(`  ⏭  User exists: ${user.email}`);
    }

    // Create or find faculty profile
    let faculty = await Faculty.findOne({ user: user._id, isDeleted: false });
    if (!faculty) {
      faculty = await Faculty.create({
        user: user._id,
        employeeId: def.employeeId,
        department: def.department,
        designation: def.designation,
        employmentType: "FULL_TIME",
        status: "ACTIVE",
        joiningDate: new Date("2022-07-01"),
        officialEmail: def.email,
      });
      console.log(`  ✔  Created faculty profile: ${faculty.employeeId}`);
    } else {
      console.log(`  ⏭  Faculty profile exists: ${faculty.employeeId}`);
    }

    createdFaculties.push(faculty);
  }

  // ─────────────────────────────────────────────
  // 4. Academic Terms
  // ─────────────────────────────────────────────
  console.log("\n📅 Seeding Academic Terms...");
  const termDefs = [
    {
      code: "AY2526-SEM1",
      name: "Semester 1 (2025-26)",
      academicYear: "2025-2026",
      termType: "SEMESTER",
      sequence: 1,
      startDate: new Date("2025-07-01"),
      endDate: new Date("2025-11-30"),
      status: "ACTIVE",
      isCurrent: true,
    },
    {
      code: "AY2526-SEM2",
      name: "Semester 2 (2025-26)",
      academicYear: "2025-2026",
      termType: "SEMESTER",
      sequence: 2,
      startDate: new Date("2026-01-01"),
      endDate: new Date("2026-05-31"),
      status: "PLANNED",
      isCurrent: false,
    },
  ];

  const createdTerms = [];
  for (const def of termDefs) {
    let term = await AcademicTerm.findOne({ code: def.code, isDeleted: false });
    if (!term) {
      term = await AcademicTerm.create(def);
      console.log(`  ✔  Created term: ${term.code}`);
    } else {
      console.log(`  ⏭  Term exists: ${term.code}`);
    }
    createdTerms.push(term);
  }

  // ─────────────────────────────────────────────
  // Summary
  // ─────────────────────────────────────────────
  console.log("\n✅ Seeding complete!");
  console.log(`   Departments  : ${createdDepts.length}`);
  console.log(`   Courses      : ${createdCourses.length}`);
  console.log(`   Faculties    : ${createdFaculties.length}`);
  console.log(`   Terms        : ${createdTerms.length}`);
  console.log("\n   Faculty login credentials:");
  for (const def of facultyUserDefs) {
    console.log(`     ${def.email}  /  Faculty@123456`);
  }

  await disconnectDatabase();
  console.log("\n🔌 Disconnected.");
}

if (require.main === module) {
  main().catch(async (err) => {
    console.error("❌ Seed failed:", err.message || err);
    await disconnectDatabase().catch(() => {});
    process.exit(1);
  });
}

module.exports = main;

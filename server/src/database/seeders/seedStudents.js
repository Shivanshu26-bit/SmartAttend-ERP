/**
 * seedStudents.js
 * Seeds sample Student User accounts + Student profiles for testing.
 *
 * Usage: node src/database/seeders/seedStudents.js
 */

"use strict";

const { connectDatabase, disconnectDatabase } = require("../../config/database");
const User = require("../../models/User.model");
const Student = require("../../models/Student.model");
const Department = require("../../models/Department.model");
const bcrypt = require("bcryptjs");

async function main() {
  console.log("🔗 Connecting to MongoDB...");
  await connectDatabase();
  console.log("✅ Connected.\n");

  // ── Get department refs ──────────────────────────────────────────────────
  const cseDept = await Department.findOne({ code: "CSE", isDeleted: false });
  const eceDept = await Department.findOne({ code: "ECE", isDeleted: false });

  if (!cseDept || !eceDept) {
    throw new Error(
      "CSE or ECE department not found. Please run seedAcademicData.js first."
    );
  }

  const passwordHash = await bcrypt.hash("Student@123456", 10);

  const studentDefs = [
    {
      email: "student1@smartattend.edu",
      firstName: "Arjun",
      lastName: "Mehta",
      universityId: "STU2025001",
      rollNumber: "CSE2025001",
      registrationNumber: "REG-CSE-2025-001",
      department: cseDept._id,
      program: { name: "Bachelor of Technology (CSE)", code: "BTCSE", level: "UG" },
      batchYear: 2025,
      currentSemester: 1,
      section: "A",
    },
    {
      email: "student2@smartattend.edu",
      firstName: "Sneha",
      lastName: "Reddy",
      universityId: "STU2025002",
      rollNumber: "CSE2025002",
      registrationNumber: "REG-CSE-2025-002",
      department: cseDept._id,
      program: { name: "Bachelor of Technology (CSE)", code: "BTCSE", level: "UG" },
      batchYear: 2025,
      currentSemester: 1,
      section: "A",
    },
    {
      email: "student3@smartattend.edu",
      firstName: "Kiran",
      lastName: "Patel",
      universityId: "STU2025003",
      rollNumber: "CSE2025003",
      registrationNumber: "REG-CSE-2025-003",
      department: cseDept._id,
      program: { name: "Bachelor of Technology (CSE)", code: "BTCSE", level: "UG" },
      batchYear: 2025,
      currentSemester: 1,
      section: "B",
    },
    {
      email: "student4@smartattend.edu",
      firstName: "Meera",
      lastName: "Iyer",
      universityId: "STU2025004",
      rollNumber: "ECE2025001",
      registrationNumber: "REG-ECE-2025-001",
      department: eceDept._id,
      program: { name: "Bachelor of Technology (ECE)", code: "BTECE", level: "UG" },
      batchYear: 2025,
      currentSemester: 1,
      section: "A",
    },
    {
      email: "student5@smartattend.edu",
      firstName: "Rohan",
      lastName: "Das",
      universityId: "STU2024001",
      rollNumber: "CSE2024001",
      registrationNumber: "REG-CSE-2024-001",
      department: cseDept._id,
      program: { name: "Bachelor of Technology (CSE)", code: "BTCSE", level: "UG" },
      batchYear: 2024,
      currentSemester: 3,
      section: "A",
    },
  ];

  console.log("🎓 Seeding Students...");
  const results = [];

  for (const def of studentDefs) {
    // Create or find User
    let user = await User.findOne({ email: def.email, isDeleted: false });
    if (!user) {
      user = await User.create({
        email: def.email,
        passwordHash,
        firstName: def.firstName,
        lastName: def.lastName,
        role: "STUDENT",
        status: "ACTIVE",
        emailVerifiedAt: new Date(),
        universityId: def.universityId,
      });
      console.log(`  ✔  Created user: ${user.email}`);
    } else {
      console.log(`  ⏭  User exists: ${user.email}`);
    }

    // Create or find Student profile
    let student = await Student.findOne({ user: user._id, isDeleted: false });
    if (!student) {
      student = await Student.create({
        user: user._id,
        rollNumber: def.rollNumber,
        registrationNumber: def.registrationNumber,
        department: def.department,
        program: def.program,
        batchYear: def.batchYear,
        currentSemester: def.currentSemester,
        section: def.section,
        admissionDate: new Date("2025-07-15"),
        status: "ACTIVE",
      });
      console.log(`  ✔  Created student profile: ${student.rollNumber}`);
    } else {
      console.log(`  ⏭  Student profile exists: ${student.rollNumber}`);
    }

    results.push({ email: def.email, rollNumber: def.rollNumber, department: def.department === cseDept._id ? "CSE" : "ECE" });
  }

  console.log("\n✅ Student seeding complete!");
  console.log(`   Total students: ${results.length}`);
  console.log("\n   Student credentials (password: Student@123456):");
  results.forEach((r) => {
    console.log(`     ${r.email}  |  Roll: ${r.rollNumber}  |  Dept: ${r.department}`);
  });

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

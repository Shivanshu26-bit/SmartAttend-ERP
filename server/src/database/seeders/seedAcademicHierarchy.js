/**
 * seedAcademicHierarchy.js
 * Seeds the complete university hierarchy: Schools, Departments, and Programs.
 * Also migrates existing Departments and Students to reference these new models.
 *
 * Usage: node src/database/seeders/seedAcademicHierarchy.js
 */

"use strict";

const mongoose = require("mongoose");
const { connectDatabase, disconnectDatabase } = require("../../config/database");
const School = require("../../models/School.model");
const Department = require("../../models/Department.model");
const Program = require("../../models/Program.model");
const Student = require("../../models/Student.model");
const Timetable = require("../../models/Timetable.model");

async function main() {
  console.log("🔗 Connecting to MongoDB...");
  await connectDatabase();
  console.log("✅ Connected.\n");

  // ─────────────────────────────────────────────
  // 1. Seed Schools
  // ─────────────────────────────────────────────
  console.log("🏫 Seeding Schools...");
  const schoolDefs = [
    { code: "SOET", name: "School of Engineering & Technology", description: "Engineering and Technology Programs" },
    { code: "SOMC", name: "School of Management & Commerce", description: "Management and Commerce Programs" },
    { code: "SOL", name: "School of Law", description: "Legal Studies and Law Programs" },
    { code: "SOAHS", name: "School of Arts, Humanities & Social Sciences", description: "Arts, Humanities, and Social Sciences" }
  ];

  const schoolsMap = {};
  for (const def of schoolDefs) {
    let school = await School.findOne({ code: def.code, isDeleted: false });
    if (!school) {
      school = await School.create(def);
      console.log(`  ✔ Created School: ${school.code} - ${school.name}`);
    } else {
      console.log(`  ⏭ School exists: ${school.code}`);
    }
    schoolsMap[school.code] = school;
  }

  // ─────────────────────────────────────────────
  // 2. Seed/Update Departments
  // ─────────────────────────────────────────────
  console.log("\n🏛️ Seeding/Updating Departments...");
  const deptDefs = [
    // SOET Departments
    { code: "CSE", name: "Computer Science & Engineering", shortName: "CSE", schoolCode: "SOET" },
    { code: "ECE", name: "Electronics & Communication Engineering", shortName: "ECE", schoolCode: "SOET" },
    { code: "MECH", name: "Mechanical Engineering", shortName: "MECH", schoolCode: "SOET" },
    { code: "BCA-DEPT", name: "Computer Applications (BCA)", shortName: "BCA-D", schoolCode: "SOET" },
    { code: "MCA-DEPT", name: "Computer Applications (MCA)", shortName: "MCA-D", schoolCode: "SOET" },
    // SOMC Departments
    { code: "MGMT", name: "Management Studies", shortName: "BBA/MBA", schoolCode: "SOMC" },
    { code: "COMM", name: "Commerce", shortName: "BCOM", schoolCode: "SOMC" },
    // SOL Departments
    { code: "LAW", name: "School of Law Department", shortName: "LAW-D", schoolCode: "SOL" },
    // SOAHS Departments
    { code: "ARTS", name: "Arts & Humanities", shortName: "ARTS-D", schoolCode: "SOAHS" },
    { code: "JOURN", name: "Journalism & Mass Communication", shortName: "JOURN-D", schoolCode: "SOAHS" }
  ];

  const deptsMap = {};
  for (const def of deptDefs) {
    const schoolObj = schoolsMap[def.schoolCode];
    if (!schoolObj) continue;

    let dept = await Department.findOne({ code: def.code, isDeleted: false });
    if (!dept) {
      // If there's an existing Department with same code but school as string, update or recreate
      dept = await Department.create({
        code: def.code,
        name: def.name,
        shortName: def.shortName,
        school: schoolObj._id,
        status: "ACTIVE"
      });
      console.log(`  ✔ Created Department: ${dept.code} under ${def.schoolCode}`);
    } else {
      // Update school ref if it is not set or is different
      dept.school = schoolObj._id;
      await dept.save();
      console.log(`  ✔ Updated School Reference for Department: ${dept.code}`);
    }
    deptsMap[dept.code] = dept;
  }

  // Handle older seeded departments from seedAcademicData.js
  const olderDepts = ["MECH", "MBA"];
  for (const code of olderDepts) {
    let dept = await Department.findOne({ code, isDeleted: false });
    if (dept && (!dept.school || typeof dept.school === "string")) {
      const schoolCode = code === "MBA" ? "SOMC" : "SOET";
      dept.school = schoolsMap[schoolCode]._id;
      await dept.save();
      console.log(`  ✔ Updated old Department ${code} to School ${schoolCode}`);
      deptsMap[code] = dept;
    }
  }

  // ─────────────────────────────────────────────
  // 3. Seed Programs
  // ─────────────────────────────────────────────
  console.log("\n🎓 Seeding Programs...");
  const programDefs = [
    // SOET Programs
    { code: "BTCSE", name: "Bachelor of Technology (CSE)", level: "UG", durationSemesters: 8, deptCode: "CSE", schoolCode: "SOET" },
    { code: "BTAIML", name: "Bachelor of Technology (AI/ML)", level: "UG", durationSemesters: 8, deptCode: "CSE", schoolCode: "SOET" },
    { code: "BTCYB", name: "Bachelor of Technology (Cyber Security)", level: "UG", durationSemesters: 8, deptCode: "CSE", schoolCode: "SOET" },
    { code: "BCA", name: "Bachelor of Computer Applications", level: "UG", durationSemesters: 6, deptCode: "BCA-DEPT", schoolCode: "SOET" },
    { code: "MCA", name: "Master of Computer Applications", level: "PG", durationSemesters: 4, deptCode: "MCA-DEPT", schoolCode: "SOET" },
    { code: "BTECE", name: "Bachelor of Technology (ECE)", level: "UG", durationSemesters: 8, deptCode: "ECE", schoolCode: "SOET" },

    // SOMC Programs
    { code: "BBA", name: "Bachelor of Business Administration", level: "UG", durationSemesters: 6, deptCode: "MGMT", schoolCode: "SOMC" },
    { code: "MBA", name: "Master of Business Administration", level: "PG", durationSemesters: 4, deptCode: "MGMT", schoolCode: "SOMC" },
    { code: "BCOM", name: "Bachelor of Commerce", level: "UG", durationSemesters: 6, deptCode: "COMM", schoolCode: "SOMC" },

    // SOL Programs
    { code: "BALB", name: "BA LLB (Hons.)", level: "UG", durationSemesters: 10, deptCode: "LAW", schoolCode: "SOL" },
    { code: "BBALB", name: "BBA LLB (Hons.)", level: "UG", durationSemesters: 10, deptCode: "LAW", schoolCode: "SOL" },
    { code: "LLM", name: "Master of Laws (LLM)", level: "PG", durationSemesters: 2, deptCode: "LAW", schoolCode: "SOL" },

    // SOAHS Programs
    { code: "BA", name: "Bachelor of Arts", level: "UG", durationSemesters: 6, deptCode: "ARTS", schoolCode: "SOAHS" },
    { code: "MA", name: "Master of Arts", level: "PG", durationSemesters: 4, deptCode: "ARTS", schoolCode: "SOAHS" },
    { code: "BJMC", name: "Journalism & Mass Communication", level: "UG", durationSemesters: 6, deptCode: "JOURN", schoolCode: "SOAHS" }
  ];

  const programsMap = {};
  for (const def of programDefs) {
    let dept = deptsMap[def.deptCode];
    if (!dept) {
      // Fallback lookup if not in map
      dept = await Department.findOne({ code: def.deptCode, isDeleted: false });
    }
    const schoolObj = schoolsMap[def.schoolCode];
    if (!dept || !schoolObj) {
      console.warn(`  ⚠️ Skipping program ${def.code} - department or school not found`);
      continue;
    }

    let program = await Program.findOne({ code: def.code, isDeleted: false });
    if (!program) {
      program = await Program.create({
        code: def.code,
        name: def.name,
        level: def.level,
        durationSemesters: def.durationSemesters,
        department: dept._id,
        school: schoolObj._id
      });
      console.log(`  ✔ Created Program: ${program.code} - ${program.name}`);
    } else {
      program.department = dept._id;
      program.school = schoolObj._id;
      await program.save();
      console.log(`  ⏭ Program exists, updated: ${program.code}`);
    }
    programsMap[program.code] = program;
  }

  // ─────────────────────────────────────────────
  // 4. Migrate Existing Students to Program refs
  // ─────────────────────────────────────────────
  console.log("\n👤 Migrating existing Students to Program references...");
  const students = await Student.find({ isDeleted: false });
  let studentMigrationsCount = 0;

  for (const student of students) {
    // If the student.program is currently an embedded object or if we need to set its ref
    if (student.program && !(student.program instanceof mongoose.Types.ObjectId)) {
      // It is likely the old embedded subdoc structure which has program.code
      const oldProgramCode = student.program.code || "BTCSE";
      const programObj = programsMap[oldProgramCode];
      if (programObj) {
        student.program = programObj._id;
        await student.save();
        console.log(`  ✔ Migrated Student ${student.rollNumber} to Program Ref: ${oldProgramCode}`);
        studentMigrationsCount++;
      } else {
        console.warn(`  ⚠️ Could not find Program matching code ${oldProgramCode} for student ${student.rollNumber}`);
      }
    }
  }

  // ─────────────────────────────────────────────
  // 5. Migrate Existing Timetable Entries to Program refs
  // ─────────────────────────────────────────────
  console.log("\n📅 Migrating existing Timetable Entries to Program references...");
  const timetables = await Timetable.find({ isDeleted: false });
  let timetableMigrationsCount = 0;

  for (const tt of timetables) {
    if (!tt.program) {
      // Find a suitable program by looking at courses or department
      // Since BTCSE is the default for CSE, we map accordingly
      let targetProgramCode = "BTCSE";
      if (tt.department) {
        const dept = await Department.findById(tt.department);
        if (dept && dept.code === "ECE") {
          targetProgramCode = "BTECE";
        }
      }
      const programObj = programsMap[targetProgramCode];
      if (programObj) {
        tt.program = programObj._id;
        await tt.save();
        console.log(`  ✔ Migrated Timetable Entry (Course: ${tt.course}) to Program Ref: ${targetProgramCode}`);
        timetableMigrationsCount++;
      }
    }
  }

  console.log("\n✅ Seeding and Migration complete!");
  console.log(`   Schools Created/Updated     : ${Object.keys(schoolsMap).length}`);
  console.log(`   Departments Created/Updated : ${Object.keys(deptsMap).length}`);
  console.log(`   Programs Created/Updated    : ${Object.keys(programsMap).length}`);
  console.log(`   Students Migrated           : ${studentMigrationsCount}`);
  console.log(`   Timetable Entries Migrated  : ${timetableMigrationsCount}`);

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

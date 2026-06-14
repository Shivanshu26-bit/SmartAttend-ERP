/**
 * seedUniversityERP.js
 * Seeds the complete K.R. Mangalam University structure, including:
 * - 5 Schools (SOET, SOMC, SOL, SOA, Basic Sciences)
 * - 10 Departments
 * - 15+ Programs
 * - 20+ Faculty profiles (linked to Schools/Depts/Subjects)
 * - 200+ Student profiles (linked to Schools/Depts/Programs/Mentors)
 * - 50+ Courses
 * - Course Allocations
 * - Timetable entries (5 days, 6 slots/day)
 * - Parent Profiles, Placement drives, and Fee structures
 *
 * Usage: node src/database/seeders/seedUniversityERP.js
 */

"use strict";

const mongoose = require("mongoose");
const dns = require("dns");
const bcrypt = require("bcryptjs");

const env = require("../../config/env");
const School = require("../../models/School.model");
const Department = require("../../models/Department.model");
const Program = require("../../models/Program.model");
const User = require("../../models/User.model");
const Student = require("../../models/Student.model");
const Faculty = require("../../models/Faculty.model");
const Course = require("../../models/Course.model");
const CourseAllocation = require("../../models/CourseAllocation.model");
const Timetable = require("../../models/Timetable.model");
const AcademicTerm = require("../../models/AcademicTerm.model");
const ParentProfile = require("../../models/ParentProfile.model");
const Company = require("../../models/Company.model");
const PlacementDrive = require("../../models/PlacementDrive.model");
const FeeStructure = require("../../models/FeeStructure.model");
const AuditLog = require("../../models/AuditLog.model");
const Enrollment = require("../../models/Enrollment.model");

dns.setServers(["8.8.8.8", "8.8.4.4"]);

// Helper arrays for random name generation
const FIRST_NAMES = [
  "Amit", "Priya", "Rahul", "Sneha", "Kiran", "Meera", "Rohan", "Ananya", "Deepak", "Sunita",
  "Sanjay", "Nehal", "Vikram", "Rajesh", "Pooja", "Arjun", "Karan", "Divya", "Suresh", "Aditi",
  "Ravi", "Jyoti", "Abhishek", "Ritu", "Manish", "Shalini", "Gaurav", "Kavita", "Nitin", "Preeti"
];

const LAST_NAMES = [
  "Sharma", "Gupta", "Verma", "Nair", "Mehta", "Reddy", "Patel", "Iyer", "Das", "Singh",
  "Joshi", "Kumar", "Chawla", "Bose", "Rao", "Mishra", "Pandey", "Sen", "Nath", "Jha",
  "Trivedi", "Sarkar", "Dubey", "Gill", "Malhotra", "Kapoor", "Choudhury", "Saxena", "Bahl", "Roy"
];

const COURSE_SUBJECTS = {
  CSE: [
    "Data Structures", "Operating Systems", "Computer Networks", "Database Systems", 
    "Software Engineering", "Theory of Computation", "Compiler Design", "Computer Architecture"
  ],
  AIML: [
    "Artificial Intelligence", "Machine Learning Foundations", "Deep Learning", "Natural Language Processing",
    "Computer Vision", "Reinforcement Learning", "AI Ethics", "Data Mining & Warehousing"
  ],
  DS: [
    "Data Science Introduction", "Statistical Inference", "Python for Data Analysis", "Big Data Analytics",
    "Data Visualization", "Data Wrangling", "Applied Statistics", "Linear Algebra for DS"
  ],
  CYBER: [
    "Cryptography", "Network Security", "Ethical Hacking", "Cyber Law & Forensics",
    "Information Security", "Application Security", "Penetration Testing", "Security Operations"
  ],
  ECE: [
    "Basic Electronics", "Digital Signal Processing", "Microprocessors", "VLSI Design",
    "Control Systems", "Electromagnetic Fields", "Analog Communications", "Embedded Systems"
  ],
  BBA: [
    "Principles of Management", "Organizational Behavior", "Business Communication", "Human Resource Management",
    "Financial Accounting", "Marketing Management", "Business Law", "Operations Research"
  ],
  BCOM: [
    "Financial Accounting", "Corporate Law", "Cost Accounting", "Income Tax",
    "Auditing", "Business Mathematics", "Macroeconomics", "Banking & Insurance"
  ],
  MBA: [
    "Strategic Management", "Managerial Economics", "Financial Management", "Consumer Behavior",
    "Business Analytics", "Supply Chain Management", "Entrepreneurship", "Corporate Governance"
  ],
  LAW: [
    "Constitutional Law", "Law of Contracts", "Family Law", "Criminal Law",
    "Jurisprudence", "Law of Torts", "Administrative Law", "Property Law"
  ],
  ARCH: [
    "Architectural Design", "Building Construction", "History of Architecture", "Theory of Design",
    "Structural Systems", "Landscape Architecture", "Urban Planning", "Computer Aided Design"
  ]
};

async function cleanDatabase() {
  console.log("🧹 Clearing existing collections...");
  const collections = [
    School, Department, Program, User, Student, Faculty, Course, 
    CourseAllocation, Timetable, AcademicTerm, ParentProfile, 
    Company, PlacementDrive, FeeStructure
  ];
  for (const model of collections) {
    await model.deleteMany({});
  }
  console.log("✅ Database cleared.");
}

async function run() {
  console.log("🔗 Connecting to MongoDB...");
  await mongoose.connect(env.mongo.uri);
  console.log("✅ Connected.");

  await cleanDatabase();

  const saltRounds = 8;
  const facultyPasswordHash = await bcrypt.hash("Faculty@123456", saltRounds);
  const studentPasswordHash = await bcrypt.hash("Student@123456", saltRounds);
  const adminPasswordHash = await bcrypt.hash("Admin@123456", saltRounds);
  const parentPasswordHash = await bcrypt.hash("Parent@123456", saltRounds);
  const poPasswordHash = await bcrypt.hash("PO@123456", saltRounds);

  // ─────────────────────────────────────────────
  // 1. Seed Academic Term
  // ─────────────────────────────────────────────
  console.log("\n📅 Seeding Academic Term...");
  const currentTerm = await AcademicTerm.create({
    code: "AY2026-SEM1",
    name: "Semester 1 (2026-27)",
    academicYear: "2026-2027",
    termType: "SEMESTER",
    sequence: 1,
    startDate: new Date("2026-07-01"),
    endDate: new Date("2026-11-30"),
    status: "ACTIVE",
    isCurrent: true
  });
  console.log(`  ✔ Created current term: ${currentTerm.code}`);

  // ─────────────────────────────────────────────
  // 2. Seed Schools
  // ─────────────────────────────────────────────
  console.log("\n🏫 Seeding Schools...");
  const schoolDefs = [
    { code: "SOET", name: "School of Engineering & Technology", description: "Engineering, Computing and Technology Programs" },
    { code: "SOMC", name: "School of Management & Commerce", description: "Business administration, commerce and management studies" },
    { code: "SOL", name: "School of Law", description: "Legal studies, BA LLB and BBA LLB programs" },
    { code: "SOA", name: "School of Architecture & Design", description: "Architecture, design and planning studies" },
    { code: "SOBS", name: "School of Basic Sciences", description: "Physics, Chemistry, Mathematics and Applied Sciences" }
  ];

  const schools = {};
  for (const def of schoolDefs) {
    schools[def.code] = await School.create(def);
    console.log(`  ✔ Created School: ${def.code}`);
  }

  // ─────────────────────────────────────────────
  // 3. Seed Departments
  // ─────────────────────────────────────────────
  console.log("\n🏛️ Seeding Departments...");
  const deptDefs = [
    { code: "CSE", name: "Computer Science & Engineering", shortName: "CSE", schoolCode: "SOET" },
    { code: "AIML", name: "Artificial Intelligence & Machine Learning", shortName: "AIML", schoolCode: "SOET" },
    { code: "DS", name: "Data Science", shortName: "DS", schoolCode: "SOET" },
    { code: "CYBER", name: "Cyber Security", shortName: "CYBER", schoolCode: "SOET" },
    { code: "ECE", name: "Electronics & Communication Engineering", shortName: "ECE", schoolCode: "SOET" },
    { code: "BBA", name: "Business Administration", shortName: "BBA", schoolCode: "SOMC" },
    { code: "BCOM", name: "Commerce", shortName: "BCOM", schoolCode: "SOMC" },
    { code: "MBA", name: "Master of Business Administration", shortName: "MBA", schoolCode: "SOMC" },
    { code: "LAW", name: "Department of Law", shortName: "LAW", schoolCode: "SOL" },
    { code: "ARCH", name: "Architecture & Design", shortName: "ARCH", schoolCode: "SOA" }
  ];

  const depts = {};
  for (const def of deptDefs) {
    const schoolObj = schools[def.schoolCode];
    depts[def.code] = await Department.create({
      code: def.code,
      name: def.name,
      shortName: def.shortName,
      school: schoolObj._id,
      status: "ACTIVE"
    });
    console.log(`  ✔ Created Department: ${def.code}`);
  }

  // ─────────────────────────────────────────────
  // 4. Seed Programs
  // ─────────────────────────────────────────────
  console.log("\n🎓 Seeding Programs...");
  const programDefs = [
    { code: "BTECH_CSE", name: "B.Tech Computer Science & Engineering", level: "UG", durationSemesters: 8, deptCode: "CSE", schoolCode: "SOET" },
    { code: "BTECH_AIML", name: "B.Tech AI / ML", level: "UG", durationSemesters: 8, deptCode: "AIML", schoolCode: "SOET" },
    { code: "BTECH_DS", name: "B.Tech Data Science", level: "UG", durationSemesters: 8, deptCode: "DS", schoolCode: "SOET" },
    { code: "BTECH_CYBER", name: "B.Tech Cyber Security", level: "UG", durationSemesters: 8, deptCode: "CYBER", schoolCode: "SOET" },
    { code: "BTECH_ECE", name: "B.Tech Electronics & Communication", level: "UG", durationSemesters: 8, deptCode: "ECE", schoolCode: "SOET" },
    { code: "BBA", name: "Bachelor of Business Administration", level: "UG", durationSemesters: 6, deptCode: "BBA", schoolCode: "SOMC" },
    { code: "BCOM_HONS", name: "B.Com (Hons.)", level: "UG", durationSemesters: 6, deptCode: "BCOM", schoolCode: "SOMC" },
    { code: "MBA", name: "Master of Business Administration", level: "PG", durationSemesters: 4, deptCode: "MBA", schoolCode: "SOMC" },
    { code: "BA_LLB", name: "BA LLB (Hons.)", level: "UG", durationSemesters: 10, deptCode: "LAW", schoolCode: "SOL" },
    { code: "BBA_LLB", name: "BBA LLB (Hons.)", level: "UG", durationSemesters: 10, deptCode: "LAW", schoolCode: "SOL" },
    { code: "BARCH", name: "Bachelor of Architecture", level: "UG", durationSemesters: 10, deptCode: "ARCH", schoolCode: "SOA" }
  ];

  const programs = {};
  for (const def of programDefs) {
    programs[def.code] = await Program.create({
      code: def.code,
      name: def.name,
      level: def.level,
      durationSemesters: def.durationSemesters,
      department: depts[def.deptCode]._id,
      school: schools[def.schoolCode]._id
    });
  }
  console.log(`  ✔ Seeded ${Object.keys(programs).length} Academic Programs.`);

  // ─────────────────────────────────────────────
  // 5. Seed Courses (Minimum 50)
  // ─────────────────────────────────────────────
  console.log("\n📚 Seeding Courses (minimum 50)...");
  const courses = [];
  const deptCodes = Object.keys(COURSE_SUBJECTS);
  
  let courseCount = 0;
  for (const deptCode of deptCodes) {
    const subjectsList = COURSE_SUBJECTS[deptCode];
    const deptObj = depts[deptCode] || depts["CSE"];
    const schoolId = deptObj.school;

    for (let i = 0; i < subjectsList.length; i++) {
      const title = subjectsList[i];
      const code = `${deptCode}${100 + i + 1}`;
      
      const course = await Course.create({
        code,
        title,
        school: schoolId,
        department: deptObj._id,
        credits: i % 2 === 0 ? 4 : 3,
        semester: (i % 4) + 1,
        courseType: "CORE",
        weeklyHours: { lecture: 3, tutorial: 1, practical: 0, total: 4 }
      });
      courses.push(course);
      courseCount++;
    }
  }

  // Add a few more generic/basic science courses to meet minimum 50 requirement
  const basicScienceSubjects = ["Engineering Physics", "Engineering Chemistry", "Applied Mathematics", "Environmental Studies", "Professional Communication"];
  const sobsSchool = schools["SOBS"];
  const cseDept = depts["CSE"];

  for (let i = 0; i < basicScienceSubjects.length; i++) {
    const course = await Course.create({
      code: `BSC${100 + i + 1}`,
      title: basicScienceSubjects[i],
      school: sobsSchool._id,
      department: cseDept._id,
      credits: 3,
      semester: 1,
      courseType: "CORE",
      weeklyHours: { lecture: 3, tutorial: 0, practical: 0, total: 3 }
    });
    courses.push(course);
    courseCount++;
  }
  console.log(`  ✔ Seeded ${courseCount} courses successfully.`);

  // ─────────────────────────────────────────────
  // 6. Seed Faculty (Minimum 20)
  // ─────────────────────────────────────────────
  console.log("\n👩‍🏫 Seeding Faculty (minimum 20)...");
  const faculties = [];
  const designations = ["PROFESSOR", "ASSOCIATE_PROFESSOR", "ASSISTANT_PROFESSOR", "LECTURER"];
  
  for (let i = 1; i <= 24; i++) {
    const firstName = FIRST_NAMES[i % FIRST_NAMES.length];
    const lastName = LAST_NAMES[i % LAST_NAMES.length];
    const email = `faculty${i}@smartattend.edu`;
    const employeeId = `KRM-FAC-${1000 + i}`;
    const phone = `+91 ${9876500000 + i}`;

    const deptKeys = Object.keys(depts);
    const deptCode = deptKeys[i % deptKeys.length];
    const deptObj = depts[deptCode];
    const schoolId = deptObj.school;

    // Create user
    const user = await User.create({
      email,
      passwordHash: facultyPasswordHash,
      firstName,
      lastName,
      role: "FACULTY",
      status: "ACTIVE",
      universityId: employeeId,
      phone,
      emailVerifiedAt: new Date()
    });

    // Match subjects for this faculty
    const facultyCourses = courses.filter(c => c.department.toString() === deptObj._id.toString()).slice(0, 3);

    // Create faculty profile
    const faculty = await Faculty.create({
      user: user._id,
      employeeId,
      school: schoolId,
      department: deptObj._id,
      designation: designations[i % designations.length],
      officialEmail: email,
      joiningDate: new Date("2024-07-01"),
      subjects: facultyCourses.map(c => c._id)
    });

    // Update user record to reference facultyProfile
    user.facultyProfile = faculty._id;
    await user.save();

    faculties.push(faculty);
    console.log(`  ✔ Seeded Faculty: Dr./Prof. ${firstName} ${lastName} (${employeeId}) - Dept: ${deptCode}`);
  }

  // ─────────────────────────────────────────────
  // 7. Seed Admin, Parent, PO Users
  // ─────────────────────────────────────────────
  console.log("\n⚙ Seeding Admin, Parent, & PO Users...");
  const adminUser = await User.create({
    email: "admin@smartattend.edu",
    passwordHash: adminPasswordHash,
    firstName: "System",
    lastName: "Admin",
    role: "ADMIN",
    status: "ACTIVE",
    universityId: "KRM-ADMIN-01",
    emailVerifiedAt: new Date()
  });
  console.log("  ✔ Seeded Admin: admin@smartattend.edu");

  const parentUser = await User.create({
    email: "parent@smartattend.edu",
    passwordHash: parentPasswordHash,
    firstName: "Rajesh",
    lastName: "Sharma",
    role: "PARENT",
    status: "ACTIVE",
    universityId: "KRM-PARENT-01",
    emailVerifiedAt: new Date()
  });
  console.log("  ✔ Seeded Parent: parent@smartattend.edu");

  const poUser = await User.create({
    email: "po@smartattend.edu",
    passwordHash: poPasswordHash,
    firstName: "Placement",
    lastName: "Officer",
    role: "PLACEMENT_OFFICER",
    status: "ACTIVE",
    universityId: "KRM-PO-01",
    emailVerifiedAt: new Date()
  });
  console.log("  ✔ Seeded PO: po@smartattend.edu");

  // ─────────────────────────────────────────────
  // 8. Seed Students (Minimum 200)
  // ─────────────────────────────────────────────
  console.log("\n🎓 Seeding Students (minimum 200)...");
  const students = [];
  const sections = ["A", "B", "C"];

  for (let i = 1; i <= 210; i++) {
    const firstName = FIRST_NAMES[(i + 13) % FIRST_NAMES.length];
    const lastName = LAST_NAMES[(i + 7) % LAST_NAMES.length];
    const email = `student${i}@smartattend.edu`;
    const rollNumber = `KRM-STU-2026-${1000 + i}`;
    const regNumber = `REG-2026-${10000 + i}`;
    const phone = `+91 ${9000000000 + i}`;

    const progKeys = Object.keys(programs);
    const progCode = progKeys[i % progKeys.length];
    const progObj = programs[progCode];
    const deptId = progObj.department;
    const schoolId = progObj.school;

    // Pick a mentor from same department
    const deptFaculties = faculties.filter(f => f.department.toString() === deptId.toString());
    const mentorObj = deptFaculties.length > 0 ? deptFaculties[i % deptFaculties.length] : faculties[0];

    const user = await User.create({
      email,
      passwordHash: studentPasswordHash,
      firstName,
      lastName,
      role: "STUDENT",
      status: "ACTIVE",
      universityId: rollNumber,
      phone,
      emailVerifiedAt: new Date()
    });

    const student = await Student.create({
      user: user._id,
      rollNumber,
      registrationNumber: regNumber,
      school: schoolId,
      department: deptId,
      program: progObj._id,
      batchYear: 2026,
      currentSemester: (i % 4) + 1,
      section: sections[i % sections.length],
      mentor: mentorObj._id,
      admissionDate: new Date("2026-07-10"),
      status: "ACTIVE"
    });

    user.studentProfile = student._id;
    await user.save();
    students.push(student);
  }
  console.log(`  ✔ Seeded ${students.length} Student profiles.`);

  // Link Student to ParentProfile
  const parentProfileObj = await ParentProfile.create({
    user: parentUser._id,
    students: [students[0]._id, students[1]._id],
    relationship: "FATHER"
  });
  parentUser.parentProfile = parentProfileObj._id;
  await parentUser.save();
  console.log("  ✔ Created Parent Profile linking parent to student1 and student2.");

  // ─────────────────────────────────────────────
  // 9. Course Allocations (Fully Populated)
  // ─────────────────────────────────────────────
  console.log("\n📚 Seeding Course Allocations...");
  const allocations = [];
  
  for (const course of courses) {
    // Find a faculty teaching in the same department
    const deptFaculties = faculties.filter(f => f.department.toString() === course.department.toString());
    const assignedFaculty = deptFaculties.length > 0 ? deptFaculties[Math.floor(Math.random() * deptFaculties.length)] : faculties[0];

    // Allocate for Section A & B
    for (const sec of ["A", "B"]) {
      const allocation = await CourseAllocation.create({
        course: course._id,
        faculty: assignedFaculty._id,
        academicTerm: currentTerm._id,
        section: sec
      });
      allocations.push(allocation);
    }
  }
  console.log(`  ✔ Created ${allocations.length} Course Allocations.`);

  // Enroll students in all courses matching their department and semester
  console.log("\n📝 Seeding Student Enrollments...");
  let enrollmentCount = 0;
  for (const stu of students) {
    const matchingCourses = courses.filter(
      c => c.department.toString() === stu.department.toString() && c.semester === stu.currentSemester
    );
    for (const c of matchingCourses) {
      const alloc = allocations.find(
        a => a.course.toString() === c._id.toString() && a.section === stu.section
      );
      const facultyId = alloc ? alloc.faculty : null;
      await Enrollment.create({
        student: stu._id,
        course: c._id,
        academicTerm: currentTerm._id,
        faculty: facultyId,
        section: stu.section,
        batchYear: stu.batchYear,
        status: "ENROLLED",
        enrollmentType: "REGULAR"
      });
      enrollmentCount++;
    }
  }
  console.log(`  ✔ Seeded ${enrollmentCount} Student Enrollment records.`);

  // ─────────────────────────────────────────────
  // 10. Timetables (5 Days, 6 Lectures/Day)
  // ─────────────────────────────────────────────
  console.log("\n📅 Seeding Timetable (5 Days, 6 slots/day)...");
  const days = ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY"];
  const timeSlots = [
    { start: "09:00", end: "09:55" },
    { start: "10:00", end: "10:55" },
    { start: "11:00", end: "11:55" },
    { start: "12:00", end: "12:55" },
    { start: "14:00", end: "14:55" },
    { start: "15:00", end: "15:55" }
  ];

  let timetableCount = 0;

  // Let's seed for top 4 departments to keep db speed normal but fully complete
  const targetDepts = [depts["CSE"], depts["AIML"], depts["BBA"], depts["LAW"]];
  
  for (const dept of targetDepts) {
    const deptCourses = courses.filter(c => c.department.toString() === dept._id.toString());
    if (deptCourses.length === 0) continue;

    for (const sem of [1, 2, 3]) {
      const semCourses = deptCourses.filter(c => c.semester === sem);
      if (semCourses.length === 0) continue;

      for (const section of ["A", "B"]) {
        for (const day of days) {
          for (let slotIndex = 0; slotIndex < timeSlots.length; slotIndex++) {
            const slot = timeSlots[slotIndex];
            const courseObj = semCourses[slotIndex % semCourses.length];

            // Get the allocated faculty
            const alloc = allocations.find(
              a => a.course.toString() === courseObj._id.toString() && a.section === section
            );
            const facultyId = alloc ? alloc.faculty : faculties[0]._id;

            let programId;
            if (dept.code === "CSE") programId = programs["BTECH_CSE"]?._id;
            else if (dept.code === "AIML") programId = programs["BTECH_AIML"]?._id;
            else if (dept.code === "DS") programId = programs["BTECH_DS"]?._id;
            else if (dept.code === "CYBER") programId = programs["BTECH_CYBER"]?._id;
            else if (dept.code === "ECE") programId = programs["BTECH_ECE"]?._id;
            else if (dept.code === "BBA") programId = programs["BBA"]?._id;
            else if (dept.code === "BCOM") programId = programs["BCOM_HONS"]?._id;
            else if (dept.code === "MBA") programId = programs["MBA"]?._id;
            else if (dept.code === "LAW") programId = programs["BA_LLB"]?._id;
            else if (dept.code === "ARCH") programId = programs["BARCH"]?._id;
            else programId = programs["BTECH_CSE"]?._id;

            await Timetable.create({
              academicTerm: currentTerm._id,
              department: dept._id,
              program: programId,
              course: courseObj._id,
              faculty: facultyId,
              section,
              semester: sem,
              batchYear: 2026,
              dayOfWeek: day,
              startTime: slot.start,
              endTime: slot.end,
              room: `Block A, Room ${200 + slotIndex + 1}`,
              recurrence: "WEEKLY",
              effectiveFrom: currentTerm.startDate,
              effectiveTo: currentTerm.endDate,
              status: "ACTIVE"
            });
            timetableCount++;
          }
        }
      }
    }
  }

  console.log(`  ✔ Seeded ${timetableCount} Timetable entries.`);

  // ─────────────────────────────────────────────
  // 11. Placement Drives & Fee Structures
  // ─────────────────────────────────────────────
  console.log("\n💼 Seeding Placements & Fees...");
  const company = await Company.create({
    name: "K.R. Mangalam Tech Corp",
    website: "https://krmangalam.edu.in",
    description: "Technology development and research services."
  });

  await PlacementDrive.create({
    company: company._id,
    title: "Graduate Engineer Trainee",
    jobRole: "GET - Developer",
    package: 12,
    locations: ["Delhi NCR", "Gurgaon"],
    branches: ["BTECH_CSE", "BTECH_AIML", "BTECH_DS"],
    cgpaCutoff: 6.5,
    batch: "2026",
    status: "ACTIVE"
  });

  // Seed fee structure for student1 and student2's program
  await FeeStructure.create({
    programCode: "BTECH_CSE",
    semester: 1,
    tuitionFee: 120000,
    examFee: 3000,
    otherCharges: 2000,
    dueDate: new Date("2026-09-30"),
    finePerDay: 50
  });
  console.log("  ✔ Seeded Google Company, GET Intern placement drive, and B.Tech CSE Fee Structure.");

  console.log("\n🚀 Seeding database completed successfully!");
  await mongoose.disconnect();
  console.log("🔌 Disconnected.");
}

run().catch(async (err) => {
  console.error("❌ Seed failed:", err.message || err);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});

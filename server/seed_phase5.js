const mongoose = require("mongoose");
const dns = require("dns");
const env = require("./src/config/env");
const User = require("./src/models/User.model");
const Student = require("./src/models/Student.model");
const ParentProfile = require("./src/models/ParentProfile.model");
const Company = require("./src/models/Company.model");
const PlacementDrive = require("./src/models/PlacementDrive.model");
const FeeStructure = require("./src/models/FeeStructure.model");

dns.setServers(["8.8.8.8", "8.8.4.4"]);

async function run() {
  console.log("Connecting to database...");
  await mongoose.connect(env.mongo.uri);
  console.log("Connected.");

  // 1. Get an existing student
  const student = await Student.findOne({ isDeleted: false }).populate("user");
  if (!student) {
    console.log("No student found! Run seedAcademicData and seedStudents first.");
    await mongoose.disconnect();
    return;
  }
  console.log(`Found student: ${student.user?.email || "Unknown"} (${student.rollNumber})`);

  // 2. Create Parent User
  const parentEmail = "parent@smartattend.edu";
  let parentUser = await User.findOne({ email: parentEmail });
  if (!parentUser) {
    parentUser = await User.create({
      email: parentEmail,
      passwordHash: "Parent@123456",
      role: "PARENT",
      firstName: "John",
      lastName: "Doe",
      status: "ACTIVE"
    });
    console.log(`Created parent user: ${parentEmail}`);
  } else {
    console.log(`Parent user already exists: ${parentEmail}`);
  }

  // 3. Create Parent Profile
  let parentProfile = await ParentProfile.findOne({ user: parentUser._id });
  if (!parentProfile) {
    parentProfile = await ParentProfile.create({
      user: parentUser._id,
      students: [student._id],
      relationship: "FATHER"
    });
    console.log(`Created ParentProfile linking to student.`);
  } else {
    if (!parentProfile.students.includes(student._id)) {
      parentProfile.students.push(student._id);
      await parentProfile.save();
      console.log(`Linked parent to student.`);
    } else {
      console.log(`Parent already linked to student.`);
    }
  }

  // 4. Create Placement Officer User
  const poEmail = "po@smartattend.edu";
  let poUser = await User.findOne({ email: poEmail });
  if (!poUser) {
    poUser = await User.create({
      email: poEmail,
      passwordHash: "PO@123456",
      role: "PLACEMENT_OFFICER",
      firstName: "Jane",
      lastName: "Smith",
      status: "ACTIVE"
    });
    console.log(`Created Placement Officer user: ${poEmail}`);
  } else {
    console.log(`Placement Officer user already exists: ${poEmail}`);
  }

  // 5. Create Company
  let company = await Company.findOne({ name: "Google LLC" });
  if (!company) {
    company = await Company.create({
      name: "Google LLC",
      website: "https://google.com",
      description: "Technology company specializing in search engine, cloud, and advertising services."
    });
    console.log("Created Google company profile.");
  } else {
    console.log("Google company profile already exists.");
  }

  // 6. Create Placement Drive
  let drive = await PlacementDrive.findOne({ company: company._id, title: "Software Engineer Intern" });
  if (!drive) {
    drive = await PlacementDrive.create({
      company: company._id,
      title: "Software Engineer Intern",
      jobRole: "SWE Intern",
      package: 18, // 18 LPA
      locations: ["Bangalore", "Hyderabad"],
      branches: [student.program?.code || "CSE"],
      cgpaCutoff: 6.0,
      batch: student.batchYear || "2026",
      status: "ACTIVE"
    });
    console.log("Created Software Engineer Intern placement drive.");
  } else {
    console.log("Software Engineer Intern placement drive already exists.");
  }

  // 7. Create Fee Structure
  let feeStruct = await FeeStructure.findOne({ programCode: student.program?.code || "BTECH_CSE", semester: student.currentSemester });
  if (!feeStruct) {
    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + 30); // 30 days from now
    
    feeStruct = await FeeStructure.create({
      programCode: student.program?.code || "BTECH_CSE",
      semester: student.currentSemester,
      tuitionFee: 95000,
      examFee: 2500,
      otherCharges: 1500,
      dueDate,
      finePerDay: 100
    });
    console.log(`Created Fee Structure for ${feeStruct.programCode} Sem ${feeStruct.semester}`);
  } else {
    console.log("Fee Structure already exists.");
  }

  await mongoose.disconnect();
  console.log("Seeding Phase 5 complete!");
}

run().catch(console.error);

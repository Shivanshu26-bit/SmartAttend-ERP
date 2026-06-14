const mongoose = require("mongoose");
const dns = require("dns");
dns.setServers(["8.8.8.8", "8.8.4.4"]);
const env = require("./src/config/env");
const School = require("./src/models/School.model");
const Department = require("./src/models/Department.model");
const Faculty = require("./src/models/Faculty.model");
const Student = require("./src/models/Student.model");
const Course = require("./src/models/Course.model");
const CourseAllocation = require("./src/models/CourseAllocation.model");
const Timetable = require("./src/models/Timetable.model");

async function checkCounts() {
  console.log("Connecting to Database...");
  await mongoose.connect(env.mongo.uri);
  console.log("Connected.");

  const counts = {
    Schools: await School.countDocuments({}),
    Departments: await Department.countDocuments({}),
    Faculty: await Faculty.countDocuments({}),
    Students: await Student.countDocuments({}),
    Courses: await Course.countDocuments({}),
    CourseAllocations: await CourseAllocation.countDocuments({}),
    TimetableEntries: await Timetable.countDocuments({})
  };

  console.log("\nDATABASE DATA COUNTS:");
  console.log(JSON.stringify(counts, null, 2));

  await mongoose.disconnect();
}

checkCounts().catch(err => {
  console.error("Verification failed:", err);
  process.exit(1);
});

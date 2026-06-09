require("dotenv").config();
const { connectDatabase, disconnectDatabase } = require("./config/database");
const Student = require("./models/Student.model");
const Faculty = require("./models/Faculty.model");
const AttendanceRecord = require("./models/AttendanceRecord.model");
const ODLeave = require("./models/ODLeave.model");
const AttendanceSession = require("./models/AttendanceSession.model");

async function fetchStats() {
  try {
    await connectDatabase();
    
    const totalStudents = await Student.countDocuments({ isDeleted: false });
    const totalFaculty = await Faculty.countDocuments({ isDeleted: false });
    
    // Calculate Overall Attendance
    const records = await AttendanceRecord.aggregate([
      { $match: { isDeleted: false } },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          present: {
            $sum: {
              $cond: [
                { $in: ["$status", ["PRESENT", "LATE", "ON_LEAVE", "EXCUSED"]] },
                1,
                0
              ]
            }
          }
        }
      }
    ]);
    const overallPercent = records.length > 0 ? (records[0].present / records[0].total) * 100 : 100;
    
    const odRequests = await ODLeave.countDocuments();
    const activeSessions = await AttendanceSession.countDocuments({ status: "OPEN", isDeleted: false });
    
    console.log("---------------------------------------");
    console.log(`TOTAL_STUDENTS: ${totalStudents}`);
    console.log(`TOTAL_FACULTY: ${totalFaculty}`);
    console.log(`ATTENDANCE_PERCENT: ${overallPercent.toFixed(1)}%`);
    console.log(`OD_REQUESTS: ${odRequests}`);
    console.log(`ACTIVE_SESSIONS: ${activeSessions}`);
    console.log("---------------------------------------");
    
    await disconnectDatabase();
  } catch (error) {
    console.error("Failed to fetch live stats:", error);
  }
}

fetchStats();

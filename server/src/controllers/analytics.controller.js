const Student = require("../models/Student.model");
const Faculty = require("../models/Faculty.model");
const Department = require("../models/Department.model");
const Course = require("../models/Course.model");
const AttendanceSession = require("../models/AttendanceSession.model");
const AttendanceRecord = require("../models/AttendanceRecord.model");
const ApiResponse = require("../utils/ApiResponse");

const getAdminDashboardStats = async (req, res, next) => {
  try {
    const [totalStudents, totalFaculty, totalDepartments, totalCourses, activeSessions] = await Promise.all([
      Student.countDocuments({ isDeleted: false }),
      Faculty.countDocuments({ isDeleted: false }),
      Department.countDocuments({ isDeleted: false }),
      Course.countDocuments({ isDeleted: false }),
      AttendanceSession.countDocuments({ status: "OPEN", isDeleted: false }),
    ]);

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

    ApiResponse.ok(res, {
      totalStudents,
      totalFaculty,
      totalDepartments,
      totalCourses,
      activeSessions,
      overallAttendance: Number(overallPercent.toFixed(1)),
    }, "Dashboard stats loaded successfully");
  } catch (error) {
    next(error);
  }
};

const getAttendanceReports = async (req, res, next) => {
  try {
    // 1. Department-wise attendance
    const deptAttendance = await AttendanceRecord.aggregate([
      { $match: { isDeleted: false } },
      {
        $lookup: {
          from: "attendancesessions",
          localField: "attendanceSession",
          foreignField: "_id",
          as: "session"
        }
      },
      { $unwind: "$session" },
      { $match: { "session.isDeleted": false } },
      {
        $lookup: {
          from: "departments",
          localField: "session.department",
          foreignField: "_id",
          as: "department"
        }
      },
      { $unwind: "$department" },
      {
        $group: {
          _id: "$department._id",
          name: { $first: "$department.name" },
          code: { $first: "$department.code" },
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
      },
      {
        $project: {
          name: 1,
          code: 1,
          percentage: {
            $cond: [
              { $eq: ["$total", 0] },
              100,
              { $multiply: [{ $divide: ["$present", "$total"] }, 100] }
            ]
          }
        }
      }
    ]);

    // 2. Course-wise attendance
    const courseAttendance = await AttendanceRecord.aggregate([
      { $match: { isDeleted: false } },
      {
        $lookup: {
          from: "attendancesessions",
          localField: "attendanceSession",
          foreignField: "_id",
          as: "session"
        }
      },
      { $unwind: "$session" },
      { $match: { "session.isDeleted": false } },
      {
        $lookup: {
          from: "courses",
          localField: "session.course",
          foreignField: "_id",
          as: "course"
        }
      },
      { $unwind: "$course" },
      {
        $group: {
          _id: "$course._id",
          name: { $first: "$course.name" },
          code: { $first: "$course.code" },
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
      },
      {
        $project: {
          name: 1,
          code: 1,
          percentage: {
            $cond: [
              { $eq: ["$total", 0] },
              100,
              { $multiply: [{ $divide: ["$present", "$total"] }, 100] }
            ]
          }
        }
      }
    ]);

    // 3. Monthly trends
    const monthlyTrendsRaw = await AttendanceRecord.aggregate([
      { $match: { isDeleted: false } },
      {
        $group: {
          _id: {
            year: { $year: "$recordedAt" },
            month: { $month: "$recordedAt" }
          },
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
      },
      { $sort: { "_id.year": 1, "_id.month": 1 } }
    ]);

    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const monthlyTrends = monthlyTrendsRaw.map(item => {
      const monthName = months[item._id.month - 1] || `Month ${item._id.month}`;
      const percentage = item.total > 0 ? (item.present / item.total) * 100 : 100;
      return {
        label: `${monthName} ${item._id.year}`,
        percentage: Number(percentage.toFixed(1)),
        totalRecords: item.total
      };
    });

    // 4. Student Ranking
    const studentRanking = await AttendanceRecord.aggregate([
      { $match: { isDeleted: false } },
      {
        $lookup: {
          from: "students",
          localField: "student",
          foreignField: "_id",
          as: "studentInfo"
        }
      },
      { $unwind: "$studentInfo" },
      { $match: { "studentInfo.isDeleted": false } },
      {
        $lookup: {
          from: "users",
          localField: "studentInfo.user",
          foreignField: "_id",
          as: "userInfo"
        }
      },
      { $unwind: "$userInfo" },
      {
        $group: {
          _id: "$studentInfo._id",
          rollNumber: { $first: "$studentInfo.rollNumber" },
          firstName: { $first: "$userInfo.firstName" },
          lastName: { $first: "$userInfo.lastName" },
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
      },
      {
        $project: {
          rollNumber: 1,
          firstName: 1,
          lastName: 1,
          percentage: {
            $cond: [
              { $eq: ["$total", 0] },
              100,
              { $multiply: [{ $divide: ["$present", "$total"] }, 100] }
            ]
          }
        }
      },
      { $sort: { percentage: -1 } },
      { $limit: 15 }
    ]);

    ApiResponse.ok(res, {
      departmentAttendance: deptAttendance.map(d => ({ ...d, percentage: Number(d.percentage.toFixed(1)) })),
      courseAttendance: courseAttendance.map(c => ({ ...c, percentage: Number(c.percentage.toFixed(1)) })),
      monthlyTrends,
      studentRanking: studentRanking.map(s => ({ ...s, percentage: Number(s.percentage.toFixed(1)) }))
    }, "Reports loaded successfully");
  } catch (error) {
    next(error);
  }
};

const getLowAttendanceAlerts = async (req, res, next) => {
  try {
    const threshold = Number(req.query.threshold) || 75;

    const lowAttendanceStudents = await AttendanceRecord.aggregate([
      { $match: { isDeleted: false } },
      {
        $lookup: {
          from: "students",
          localField: "student",
          foreignField: "_id",
          as: "studentInfo"
        }
      },
      { $unwind: "$studentInfo" },
      { $match: { "studentInfo.isDeleted": false } },
      {
        $lookup: {
          from: "departments",
          localField: "studentInfo.department",
          foreignField: "_id",
          as: "department"
        }
      },
      { $unwind: { path: "$department", preserveNullAndEmptyArrays: true } },
      {
        $lookup: {
          from: "users",
          localField: "studentInfo.user",
          foreignField: "_id",
          as: "userInfo"
        }
      },
      { $unwind: "$userInfo" },
      {
        $group: {
          _id: "$studentInfo._id",
          rollNumber: { $first: "$studentInfo.rollNumber" },
          firstName: { $first: "$userInfo.firstName" },
          lastName: { $first: "$userInfo.lastName" },
          departmentName: { $first: "$department.name" },
          departmentCode: { $first: "$department.code" },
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
      },
      {
        $project: {
          rollNumber: 1,
          firstName: 1,
          lastName: 1,
          departmentName: 1,
          departmentCode: 1,
          percentage: {
            $cond: [
              { $eq: ["$total", 0] },
              100,
              { $multiply: [{ $divide: ["$present", "$total"] }, 100] }
            ]
          }
        }
      },
      { $match: { percentage: { $lt: threshold } } },
      { $sort: { percentage: 1 } }
    ]);

    const deptWarningsMap = {};
    lowAttendanceStudents.forEach(student => {
      const code = student.departmentCode || "Other";
      deptWarningsMap[code] = (deptWarningsMap[code] || 0) + 1;
    });

    const departmentWarnings = Object.keys(deptWarningsMap).map(code => ({
      code,
      count: deptWarningsMap[code]
    }));

    ApiResponse.ok(res, {
      students: lowAttendanceStudents.map(s => ({ ...s, percentage: Number(s.percentage.toFixed(1)) })),
      departmentWarnings,
    }, "Low attendance alerts loaded successfully");
  } catch (error) {
    next(error);
  }
};

const triggerLowAttendanceWarnings = async (req, res, next) => {
  try {
    const threshold = Number(req.body.threshold) || 75;
    const notificationService = require("../services/notification.service");

    const lowAttendanceStudents = await AttendanceRecord.aggregate([
      { $match: { isDeleted: false } },
      {
        $lookup: {
          from: "students",
          localField: "student",
          foreignField: "_id",
          as: "studentInfo"
        }
      },
      { $unwind: "$studentInfo" },
      { $match: { "studentInfo.isDeleted": false } },
      {
        $lookup: {
          from: "users",
          localField: "studentInfo.user",
          foreignField: "_id",
          as: "userInfo"
        }
      },
      { $unwind: "$userInfo" },
      {
        $group: {
          _id: "$studentInfo._id",
          rollNumber: { $first: "$studentInfo.rollNumber" },
          firstName: { $first: "$userInfo.firstName" },
          lastName: { $first: "$userInfo.lastName" },
          email: { $first: "$userInfo.email" },
          user: { $first: "$userInfo" },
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
      },
      {
        $project: {
          rollNumber: 1,
          firstName: 1,
          lastName: 1,
          email: 1,
          user: 1,
          percentage: {
            $cond: [
              { $eq: ["$total", 0] },
              100,
              { $multiply: [{ $divide: ["$present", "$total"] }, 100] }
            ]
          }
        }
      },
      { $match: { percentage: { $lt: threshold } } }
    ]);

    for (const student of lowAttendanceStudents) {
      const studentRec = {
        _id: student._id,
        user: student.user
      };
      await notificationService.sendLowAttendanceWarning(
        studentRec,
        "General Courses",
        Number(student.percentage.toFixed(1))
      );
    }

    ApiResponse.ok(
      res,
      { count: lowAttendanceStudents.length },
      "Low attendance warning notifications triggered successfully"
    );
  } catch (error) {
    next(error);
  }
};

const getProxySummary = async (req, res, next) => {
  try {
    const ProxyAttempt = require("../models/ProxyAttempt.model");

    const totalAttempts = await ProxyAttempt.countDocuments();

    const byType = await ProxyAttempt.aggregate([
      {
        $group: {
          _id: "$attemptType",
          count: { $sum: 1 }
        }
      }
    ]);

    const recentAttempts = await ProxyAttempt.find()
      .populate({
        path: "student",
        populate: { path: "user", select: "firstName lastName email" }
      })
      .populate({
        path: "attendanceSession",
        populate: { path: "course", select: "code title" }
      })
      .sort({ timestamp: -1 })
      .limit(20)
      .lean();

    ApiResponse.ok(res, {
      totalAttempts,
      byType,
      recentAttempts
    }, "Proxy attempts summary loaded successfully");
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAdminDashboardStats,
  getAttendanceReports,
  getLowAttendanceAlerts,
  triggerLowAttendanceWarnings,
  getProxySummary
};

const AttendanceRecord = require("../models/AttendanceRecord.model");
const AttendanceSession = require("../models/AttendanceSession.model");
const Student = require("../models/Student.model");

const getExportData = async (query = {}) => {
  const filter = {};
  if (query.sessionId) {
    filter.attendanceSession = query.sessionId;
  }
  if (query.studentId) {
    filter.student = query.studentId;
  }

  const records = await AttendanceRecord.find(filter)
    .populate({
      path: "student",
      populate: { path: "user", select: "firstName lastName email" },
    })
    .populate({
      path: "attendanceSession",
      populate: { path: "course", select: "name code" },
    })
    .sort({ recordedAt: -1 });

  return records.map((r) => ({
    studentName: r.student?.user ? `${r.student.user.firstName} ${r.student.user.lastName || ""}` : "Unknown",
    rollNumber: r.student?.rollNumber || "N/A",
    courseCode: r.attendanceSession?.course?.code || "N/A",
    courseName: r.attendanceSession?.course?.name || "N/A",
    sessionDate: r.attendanceSession?.sessionDate ? new Date(r.attendanceSession.sessionDate).toLocaleDateString() : "N/A",
    status: r.status,
    recordedAt: r.recordedAt ? new Date(r.recordedAt).toLocaleString() : "N/A",
    reason: r.reason || "N/A",
  }));
};

const generateCSV = (data) => {
  const headers = ["Student Name", "Roll Number", "Course Code", "Course Name", "Session Date", "Status", "Recorded At", "Notes/Reason"];
  const rows = data.map((item) => [
    `"${item.studentName.replace(/"/g, '""')}"`,
    `"${item.rollNumber}"`,
    `"${item.courseCode}"`,
    `"${item.courseName.replace(/"/g, '""')}"`,
    `"${item.sessionDate}"`,
    `"${item.status}"`,
    `"${item.recordedAt}"`,
    `"${item.reason.replace(/"/g, '""')}"`,
  ]);

  return [headers.join(","), ...rows.map((row) => row.join(","))].join("\n");
};

const generateHTML = (data) => {
  const rowsHtml = data
    .map(
      (item) => `
    <tr style="border-bottom: 1px solid #ddd;">
      <td style="padding: 10px; text-align: left;">${item.studentName}</td>
      <td style="padding: 10px; text-align: left;">${item.rollNumber}</td>
      <td style="padding: 10px; text-align: left;">${item.courseCode}</td>
      <td style="padding: 10px; text-align: left;">${item.courseName}</td>
      <td style="padding: 10px; text-align: left;">${item.sessionDate}</td>
      <td style="padding: 10px; text-align: left; font-weight: bold; color: ${
        item.status === "PRESENT" ? "#22c55e" : item.status === "ON_LEAVE" ? "#06b6d4" : "#ef4444"
      }">${item.status}</td>
      <td style="padding: 10px; text-align: left;">${item.recordedAt}</td>
      <td style="padding: 10px; text-align: left;">${item.reason}</td>
    </tr>
  `
    )
    .join("");

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <title>Attendance Report</title>
      <style>
        body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; margin: 40px; color: #333; }
        table { width: 100%; border-collapse: collapse; margin-top: 20px; }
        th { background-color: #f4f4f5; color: #27272a; padding: 12px 10px; text-align: left; border-bottom: 2px solid #ddd; }
        h1 { color: #0f172a; font-size: 24px; margin-bottom: 5px; }
        p { color: #71717a; margin-top: 0; }
        @media print {
          body { margin: 20px; }
          button { display: none; }
        }
      </style>
    </head>
    <body>
      <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #06b6d4; padding-bottom: 15px; margin-bottom: 25px;">
        <div>
          <h1>SmartAttend ERP — Attendance Record Export</h1>
          <p>Generated on ${new Date().toLocaleString()}</p>
        </div>
        <button onclick="window.print()" style="padding: 10px 20px; background-color: #06b6d4; color: white; border: none; border-radius: 6px; cursor: pointer; font-weight: bold;">Print / Save as PDF</button>
      </div>
      <table>
        <thead>
          <tr>
            <th>Student Name</th>
            <th>Roll Number</th>
            <th>Course Code</th>
            <th>Course Name</th>
            <th>Session Date</th>
            <th>Status</th>
            <th>Recorded At</th>
            <th>Notes/Reason</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml}
        </tbody>
      </table>
    </body>
    </html>
  `;
};

module.exports = {
  getExportData,
  generateCSV,
  generateHTML,
};

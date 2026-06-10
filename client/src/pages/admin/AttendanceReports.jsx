import React, { useState } from "react";
import { GraduationCap, BarChart2, BookOpen, Clock, RefreshCw, Trophy } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "../../components/Card";
import Button from "../../components/Button";
import Alert from "../../components/Alert";
import { analytics } from "../../api/endpoints";
import useAsync from "../../hooks/useAsync";

const AttendanceReports = () => {
  const [activeTab, setActiveTab] = useState("departments");

  const reportsHook = useAsync(async () => {
    const res = await analytics.getReports();
    return res.data.data;
  }, [], { immediate: true });

  const data = reportsHook.data || {
    departmentAttendance: [],
    courseAttendance: [],
    monthlyTrends: [],
    studentRanking: []
  };
  const loading = reportsHook.loading;
  const error = reportsHook.error;

  const tabs = [
    { id: "departments", label: "Department Stats", icon: BarChart2 },
    { id: "courses", label: "Course Stats", icon: BookOpen },
    { id: "trends", label: "Monthly Trends", icon: Clock },
    { id: "ranking", label: "Student Ranking", icon: Trophy },
  ];

    const token = localStorage.getItem("accessToken") || "";
    return (
    <div>
      <div className="mb-8 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-100">Attendance Reports</h1>
          <p className="text-slate-400 mt-2">Comprehensive reports for departments, courses, and overall student attendance</p>
        </div>
        <div className="flex gap-2">
          <a
            href={`/api/reports/export/csv?token=${token}`}
            download
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-100 rounded-lg text-sm font-semibold border border-slate-700 hover:border-slate-600 transition-all flex items-center gap-1.5"
          >
            Export CSV
          </a>
          <a
            href={`/api/reports/export/excel?token=${token}`}
            download
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-100 rounded-lg text-sm font-semibold border border-slate-700 hover:border-slate-600 transition-all flex items-center gap-1.5"
          >
            Export Excel
          </a>
          <button
            onClick={() => window.open(`/api/reports/export/pdf?token=${token}`, "_blank")}
            className="px-4 py-2 bg-cyan-600 hover:bg-cyan-700 text-white rounded-lg text-sm font-semibold transition-all flex items-center gap-1.5"
          >
            Print PDF
          </button>
          <Button
            variant="secondary"
            className="gap-2"
            onClick={() => reportsHook.execute()}
            disabled={loading}
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </div>
      </div>

      {error && (
        <Alert type="error" className="mb-6">
          {error.response?.data?.message || error.message || "Failed to load attendance reports"}
        </Alert>
      )}

      {/* Tabs */}
      <div className="flex border-b border-slate-800 mb-8 space-x-4">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isSelected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-3 text-sm font-semibold border-b-2 transition-all duration-200 ${
                isSelected
                  ? "border-cyan-500 text-cyan-400"
                  : "border-transparent text-slate-400 hover:text-slate-200"
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Loading state inside report content */}
      {loading ? (
        <div className="text-center py-20 bg-slate-900/40 border border-slate-800 rounded-xl">
          <div className="w-10 h-10 border-4 border-slate-700 border-t-cyan-500 rounded-full animate-spin mx-auto mb-3" />
          <p className="text-slate-400">Compiling statistics & charts...</p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* 1. Departments Tab */}
          {activeTab === "departments" && (
            <Card>
              <CardHeader>
                <CardTitle>Attendance by Department</CardTitle>
              </CardHeader>
              <CardContent>
                {data.departmentAttendance.length === 0 ? (
                  <div className="text-center py-8 text-slate-500">No department stats available.</div>
                ) : (
                  <div className="space-y-6">
                    {data.departmentAttendance.map((dept) => (
                      <div key={dept._id} className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span className="font-semibold text-slate-200">
                            {dept.name} ({dept.code})
                          </span>
                          <span className="text-cyan-400 font-bold">{dept.percentage}%</span>
                        </div>
                        <div className="w-full bg-slate-800 rounded-full h-3">
                          <div
                            className={`h-3 rounded-full ${
                              dept.percentage >= 75 ? "bg-cyan-500" : "bg-red-500"
                            }`}
                            style={{ width: `${Math.min(dept.percentage, 100)}%` }}
                          ></div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* 2. Courses Tab */}
          {activeTab === "courses" && (
            <Card>
              <CardHeader>
                <CardTitle>Attendance by Course</CardTitle>
              </CardHeader>
              <CardContent>
                {data.courseAttendance.length === 0 ? (
                  <div className="text-center py-8 text-slate-500">No course stats available.</div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {data.courseAttendance.map((c) => (
                      <div
                        key={c._id}
                        className="p-4 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between"
                      >
                        <div>
                          <span className="text-xs text-slate-500 font-semibold block">{c.code}</span>
                          <span className="text-slate-200 font-bold text-lg block truncate max-w-[200px]">
                            {c.name}
                          </span>
                        </div>
                        <div className="text-right">
                          <span
                            className={`text-xl font-black ${
                              c.percentage >= 75 ? "text-green-400" : "text-red-400"
                            }`}
                          >
                            {c.percentage}%
                          </span>
                          <p className="text-[10px] text-slate-500">Average Attendance</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* 3. Monthly Trends Tab */}
          {activeTab === "trends" && (
            <Card>
              <CardHeader>
                <CardTitle>Monthly Attendance Trends</CardTitle>
              </CardHeader>
              <CardContent>
                {data.monthlyTrends.length === 0 ? (
                  <div className="text-center py-8 text-slate-500">No monthly trends data recorded.</div>
                ) : (
                  <div className="space-y-6">
                    {data.monthlyTrends.map((t) => (
                      <div key={t.label} className="flex items-center gap-4">
                        <div className="w-24 text-sm font-semibold text-slate-400">{t.label}</div>
                        <div className="flex-1 bg-slate-800 rounded-full h-3">
                          <div
                            className="bg-indigo-500 h-3 rounded-full"
                            style={{ width: `${t.percentage}%` }}
                          ></div>
                        </div>
                        <div className="w-20 text-right text-sm font-bold text-slate-200">
                          {t.percentage}%
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* 4. Student Ranking Tab */}
          {activeTab === "ranking" && (
            <Card>
              <CardHeader>
                <CardTitle>Top Student Attendance Ranking</CardTitle>
              </CardHeader>
              <CardContent>
                {data.studentRanking.length === 0 ? (
                  <div className="text-center py-8 text-slate-500">No ranking data found.</div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b border-slate-800 text-left">
                          <th className="px-4 py-3 text-sm font-semibold text-slate-300">Rank</th>
                          <th className="px-4 py-3 text-sm font-semibold text-slate-300">Roll Number</th>
                          <th className="px-4 py-3 text-sm font-semibold text-slate-300">Name</th>
                          <th className="px-4 py-3 text-right text-sm font-semibold text-slate-300">
                            Attendance
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.studentRanking.map((s, index) => (
                          <tr key={s._id} className="border-b border-slate-800 hover:bg-slate-800/30">
                            <td className="px-4 py-3 text-slate-400 font-bold">#{index + 1}</td>
                            <td className="px-4 py-3 font-semibold text-cyan-400">{s.rollNumber}</td>
                            <td className="px-4 py-3 text-slate-200">
                              {s.firstName} {s.lastName}
                            </td>
                            <td className="px-4 py-3 text-right">
                              <span
                                className={`font-bold ${
                                  s.percentage >= 90
                                    ? "text-emerald-400"
                                    : s.percentage >= 75
                                    ? "text-cyan-400"
                                    : "text-red-400"
                                }`}
                              >
                                {s.percentage}%
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
};

export default AttendanceReports;

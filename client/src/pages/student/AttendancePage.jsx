import React, { useEffect, useState } from "react";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
} from "../../components/Card";
import { Input } from "../../components/Form";
import Button from "../../components/Button";
import Alert from "../../components/Alert";
import { attendance } from "../../api/endpoints";
import { Clock, MapPin, CheckCircle, AlertCircle, TrendingUp, TrendingDown, Minus, BarChart3, Users, XCircle } from "lucide-react";

const AttendancePage = () => {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filters, setFilters] = useState({
    page: 1,
    limit: 50,
    status: "",
  });

  useEffect(() => {
    loadAttendanceRecords();
  }, [filters]);

  const loadAttendanceRecords = async () => {
    setLoading(true);
    setError(null);
    try {
      const cleanedFilters = { ...filters };
      if (!cleanedFilters.status) {
        delete cleanedFilters.status;
      }
      const response = await attendance.listRecords(cleanedFilters);
      setRecords(response.data.data || []);
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to load attendance records",
      );
    } finally {
      setLoading(false);
    }
  };

  // Compute summary stats
  const totalClasses = records.length;
  const presentCount = records.filter(r => r.status === "PRESENT" || r.status === "LATE").length;
  const absentCount = records.filter(r => r.status === "ABSENT").length;
  const onDutyCount = records.filter(r => r.status === "ON_DUTY").length;
  const attendancePct = totalClasses > 0 ? Math.round((presentCount / totalClasses) * 100) : 0;

  // Trend: compare last 10 vs first 10
  const getTrend = () => {
    if (records.length < 5) return "stable";
    const recent = records.slice(0, Math.floor(records.length / 2));
    const older = records.slice(Math.floor(records.length / 2));
    const recentPct = recent.length > 0 ? recent.filter(r => r.status === "PRESENT" || r.status === "LATE").length / recent.length : 0;
    const olderPct = older.length > 0 ? older.filter(r => r.status === "PRESENT" || r.status === "LATE").length / older.length : 0;
    if (recentPct > olderPct + 0.05) return "improving";
    if (recentPct < olderPct - 0.05) return "declining";
    return "stable";
  };

  const trend = getTrend();

  const getStatusIcon = (status) => {
    if (status === "PRESENT")
      return <CheckCircle className="w-5 h-5 text-green-400" />;
    if (status === "ABSENT")
      return <XCircle className="w-5 h-5 text-red-400" />;
    if (status === "LATE")
      return <Clock className="w-5 h-5 text-amber-400" />;
    return <Clock className="w-5 h-5 text-yellow-400" />;
  };

  const getStatusColor = (status) => {
    if (status === "PRESENT") return "bg-green-600/20 text-green-400 border-green-500/30";
    if (status === "ABSENT") return "bg-red-600/20 text-red-400 border-red-500/30";
    if (status === "LATE") return "bg-amber-600/20 text-amber-400 border-amber-500/30";
    if (status === "ON_DUTY") return "bg-blue-600/20 text-blue-400 border-blue-500/30";
    return "bg-slate-600/20 text-slate-400 border-slate-500/30";
  };

  const statusLabel = (status) => {
    if (status === "PRESENT") return "Present";
    if (status === "ABSENT") return "Absent";
    if (status === "LATE") return "Late (Counted)";
    if (status === "ON_DUTY") return "On Duty";
    return status;
  };

  const token = localStorage.getItem("accessToken") || "";

  return (
    <div className="space-y-8 animate-fade-in font-sans">
      {/* Page header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 pb-6 border-b border-slate-800/60">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-white">
            My Attendance Record
          </h1>
          <p className="text-slate-400 mt-1 text-sm">
            Track your verified attendance across all enrolled subjects this semester
          </p>
        </div>
        <div className="flex items-center gap-3 w-full md:w-auto">
          <a
            href={`/api/reports/export/csv?token=${token}`}
            download
            className="flex-1 md:flex-none px-4 py-2.5 bg-slate-800/80 hover:bg-slate-700/80 text-slate-300 rounded-xl text-xs font-bold border border-slate-700/50 transition-all text-center flex items-center justify-center gap-1.5"
          >
            Export CSV
          </a>
          <a
            href={`/api/reports/export/excel?token=${token}`}
            download
            className="flex-1 md:flex-none px-4 py-2.5 bg-slate-800/80 hover:bg-slate-700/80 text-slate-300 rounded-xl text-xs font-bold border border-slate-700/50 transition-all text-center flex items-center justify-center gap-1.5"
          >
            Export Excel
          </a>
          <button
            onClick={() => window.open(`/api/reports/export/pdf?token=${token}`, "_blank")}
            className="flex-1 md:flex-none px-5 py-2.5 bg-primary-600 hover:bg-primary-700 text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5"
          >
            Print PDF
          </button>
        </div>
      </div>

      {error && (
        <Alert type="error" className="mb-6 rounded-2xl">
          {error}
        </Alert>
      )}

      {/* Summary Cards — shown before logs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-slate-900/40 border-slate-800/80">
          <CardContent className="pt-5 pb-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Attendance Rate</p>
            <p className={`text-3xl font-extrabold mt-2 ${attendancePct >= 75 ? "text-emerald-400" : "text-red-400"}`}>
              {loading ? "—" : `${attendancePct}%`}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              {attendancePct >= 75 ? "✓ Above minimum (75%)" : "⚠ Below minimum (75%)"}
            </p>
          </CardContent>
        </Card>

        <Card className="bg-slate-900/40 border-slate-800/80">
          <CardContent className="pt-5 pb-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Classes Present</p>
            <p className="text-3xl font-extrabold mt-2 text-emerald-400">
              {loading ? "—" : presentCount}
            </p>
            <p className="text-xs text-slate-500 mt-1">out of {totalClasses} total sessions</p>
          </CardContent>
        </Card>

        <Card className="bg-slate-900/40 border-slate-800/80">
          <CardContent className="pt-5 pb-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Classes Absent</p>
            <p className={`text-3xl font-extrabold mt-2 ${absentCount > 0 ? "text-red-400" : "text-slate-400"}`}>
              {loading ? "—" : absentCount}
            </p>
            <p className="text-xs text-slate-500 mt-1">{onDutyCount} on-duty / OD exemptions</p>
          </CardContent>
        </Card>

        <Card className="bg-slate-900/40 border-slate-800/80">
          <CardContent className="pt-5 pb-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Attendance Trend</p>
            <div className="flex items-center gap-2 mt-2">
              {trend === "improving" && <TrendingUp className="w-6 h-6 text-emerald-400" />}
              {trend === "declining" && <TrendingDown className="w-6 h-6 text-red-400" />}
              {trend === "stable" && <Minus className="w-6 h-6 text-slate-400" />}
              <p className={`text-lg font-bold capitalize ${trend === "improving" ? "text-emerald-400" : trend === "declining" ? "text-red-400" : "text-slate-400"}`}>
                {loading ? "—" : trend.charAt(0).toUpperCase() + trend.slice(1)}
              </p>
            </div>
            <p className="text-xs text-slate-500 mt-1">Based on recent sessions</p>
          </CardContent>
        </Card>
      </div>

      {/* Filter Card */}
      <Card className="bg-slate-900/30 border-slate-800/85 backdrop-blur-md">
        <CardHeader>
          <CardTitle className="text-sm font-bold text-slate-300 uppercase tracking-wider">Filter Attendance Logs</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Input
              type="text"
              placeholder="Search by subject name..."
              className="bg-slate-950/60 border-slate-800 rounded-xl text-sm"
              onChange={(e) =>
                setFilters({ ...filters, search: e.target.value })
              }
            />
            <select
              className="px-4 py-2.5 rounded-xl bg-slate-950/60 border border-slate-800 text-slate-300 text-sm focus:outline-none transition-all"
              onChange={(e) =>
                setFilters({ ...filters, status: e.target.value })
              }
            >
              <option value="">All Statuses</option>
              <option value="PRESENT">Present</option>
              <option value="ABSENT">Absent</option>
              <option value="LATE">Late (Counted)</option>
              <option value="ON_DUTY">On Duty (OD)</option>
            </select>
            <Button
              onClick={loadAttendanceRecords}
              variant="secondary"
              className="bg-slate-800/70 hover:bg-slate-700/70 border border-slate-700 text-slate-300 rounded-xl text-sm transition-all"
            >
              Refresh
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Attendance Log */}
      <Card className="bg-slate-900/40 border border-slate-800/80 backdrop-blur-md shadow-2xl rounded-2xl overflow-hidden">
        <CardHeader className="pb-4 border-b border-slate-800/60 bg-slate-900/20">
          <CardTitle className="text-lg font-bold text-slate-100 flex items-center justify-between">
            <span>Attendance Log</span>
            <span className="text-xs font-semibold px-2.5 py-1 bg-slate-800 text-slate-400 rounded-full border border-slate-700/50">
              {records.length} records
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-6 px-6">
          {loading ? (
            <div className="text-center py-16">
              <div className="w-10 h-10 border-4 border-slate-800 border-t-primary-500 rounded-full animate-spin mx-auto mb-4" />
              <p className="text-slate-400 text-xs font-medium uppercase tracking-wider">Retrieving logs...</p>
            </div>
          ) : records.length === 0 ? (
            <div className="text-center py-16">
              <BarChart3 className="w-10 h-10 text-slate-700 mx-auto mb-3" />
              <p className="text-slate-400 font-semibold">No Attendance Records Found</p>
              <p className="text-slate-600 text-sm mt-1">You haven't marked attendance for any sessions yet.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {records.map((record) => {
                const borderColors = {
                  PRESENT: "border-l-emerald-500 bg-emerald-950/5 hover:bg-emerald-950/10",
                  ABSENT: "border-l-rose-500 bg-rose-950/5 hover:bg-rose-950/10",
                  LATE: "border-l-amber-500 bg-amber-950/5 hover:bg-amber-950/10",
                  ON_DUTY: "border-l-blue-500 bg-blue-950/5 hover:bg-blue-950/10"
                };
                const currentBorder = borderColors[record.status] || "border-l-slate-500 bg-slate-900/40 hover:bg-slate-900/60";

                const courseName = record.enrollment?.course?.name || record.enrollment?.course?.title || "Subject Name Not Available";
                const courseCode = record.enrollment?.course?.code;
                const gpsLocation = record.verification?.gps?.location || "Main Campus";

                return (
                  <div
                    key={record._id}
                    className={`flex flex-col sm:flex-row sm:items-center justify-between p-4 rounded-xl border-y border-r border-slate-800/60 border-l-4 ${currentBorder} transition-all duration-200 group gap-3 shadow-sm`}
                  >
                    <div className="flex-1">
                      <div className="flex items-start gap-3">
                        <div className="mt-0.5 shrink-0">
                          {getStatusIcon(record.status)}
                        </div>
                        <div>
                          <p className="font-semibold text-slate-100 text-sm">
                            {courseName}
                          </p>
                          {courseCode && (
                            <p className="text-xs text-slate-500 mt-0.5">({courseCode})</p>
                          )}
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400 mt-2">
                            <span className="flex items-center gap-1">
                              <Clock className="w-3 h-3 text-slate-500" />
                              {new Date(record.recordedAt).toLocaleDateString(undefined, { dateStyle: 'medium' })}
                              {" "}
                              {new Date(record.recordedAt).toLocaleTimeString(undefined, { timeStyle: 'short' })}
                            </span>
                            <span className="flex items-center gap-1">
                              <MapPin className="w-3 h-3 text-slate-500" />
                              {gpsLocation}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                    <span
                      className={`self-start sm:self-center px-3 py-1 rounded-full text-[10px] font-extrabold tracking-widest uppercase border ${getStatusColor(record.status)}`}
                    >
                      {statusLabel(record.status)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default AttendancePage;

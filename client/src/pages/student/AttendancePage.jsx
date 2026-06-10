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
import { Clock, MapPin, CheckCircle, AlertCircle } from "lucide-react";

const AttendancePage = () => {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filters, setFilters] = useState({
    page: 1,
    limit: 10,
    status: "",
  });

  useEffect(() => {
    loadAttendanceRecords();
  }, [filters]);

  const loadAttendanceRecords = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await attendance.listRecords(filters);
      setRecords(response.data.data || []);
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to load attendance records",
      );
    } finally {
      setLoading(false);
    }
  };

  const getStatusIcon = (status) => {
    if (status === "PRESENT")
      return <CheckCircle className="w-5 h-5 text-green-400" />;
    if (status === "ABSENT")
      return <AlertCircle className="w-5 h-5 text-red-400" />;
    return <Clock className="w-5 h-5 text-yellow-400" />;
  };

  const getStatusColor = (status) => {
    if (status === "PRESENT") return "bg-green-600/20 text-green-400";
    if (status === "ABSENT") return "bg-red-600/20 text-red-400";
    return "bg-yellow-600/20 text-yellow-400";
  };

  const token = localStorage.getItem("accessToken") || "";
  return (
    <div>
      <div className="mb-8 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-100">
            Attendance Records
          </h1>
          <p className="text-slate-400 mt-2">View your attendance history</p>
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
        </div>
      </div>

      {error && (
        <Alert type="error" className="mb-6">
          {error}
        </Alert>
      )}

      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Filters</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Input
              type="text"
              placeholder="Search by course..."
              onChange={(e) =>
                setFilters({ ...filters, search: e.target.value })
              }
            />
            <select
              className="px-4 py-2.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-100 focus:outline-none focus:border-cyan-500"
              onChange={(e) =>
                setFilters({ ...filters, status: e.target.value })
              }
            >
              <option value="">All Statuses</option>
              <option value="PRESENT">Present</option>
              <option value="ABSENT">Absent</option>
              <option value="LATE">Late</option>
            </select>
            <Button onClick={loadAttendanceRecords} variant="secondary">
              Refresh
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Attendance History</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8">
              <div className="w-8 h-8 border-4 border-slate-700 border-t-cyan-500 rounded-full animate-spin mx-auto mb-3" />
              <p className="text-slate-400">Loading records...</p>
            </div>
          ) : records.length === 0 ? (
            <div className="text-center py-8 text-slate-400">
              No attendance records found
            </div>
          ) : (
            <div className="space-y-3">
              {records.map((record) => (
                <div
                  key={record._id}
                  className="flex items-center justify-between p-4 bg-slate-800/50 rounded-lg hover:bg-slate-800/70 transition-colors"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      {getStatusIcon(record.status)}
                      <div>
                        <p className="font-medium text-slate-100">
                          {record.enrollment?.course?.name || "Course"}
                        </p>
                        <div className="flex items-center gap-4 text-sm text-slate-400 mt-1">
                          <span className="flex items-center gap-1">
                            <Clock className="w-4 h-4" />
                            {new Date(record.recordedAt).toLocaleDateString()}
                          </span>
                          <span className="flex items-center gap-1">
                            <MapPin className="w-4 h-4" />
                            {record.verification?.gps?.location || "On-campus"}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                  <span
                    className={`px-4 py-2 rounded-full text-sm font-medium ${getStatusColor(
                      record.status,
                    )}`}
                  >
                    {record.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default AttendancePage;

import React, { useState } from "react";
import { AlertTriangle, Search, Percent, RefreshCw } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "../../components/Card";
import Button from "../../components/Button";
import { Input } from "../../components/Form";
import Alert from "../../components/Alert";
import { analytics } from "../../api/endpoints";
import useAsync from "../../hooks/useAsync";

const AttendanceAnalytics = () => {
  const [threshold, setThreshold] = useState(75);
  const [searchTerm, setSearchTerm] = useState("");

  const alertsHook = useAsync(
    async () => {
      const res = await analytics.getAlerts({ threshold });
      return res.data.data;
    },
    [threshold],
    { immediate: true }
  );

  const data = alertsHook.data || { students: [], departmentWarnings: [] };
  const loading = alertsHook.loading;
  const error = alertsHook.error;

  // Client-side search filtering on the fetched low-attendance students
  const filteredStudents = data.students.filter(
    (s) =>
      s.rollNumber?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      `${s.firstName} ${s.lastName}`.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.departmentName?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const [sendingWarnings, setSendingWarnings] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [warnError, setWarnError] = useState("");

  const handleTriggerWarnings = async () => {
    if (!window.confirm(`Are you sure you want to send warning notifications to all students below ${threshold}%?`)) {
      return;
    }
    setSendingWarnings(true);
    setSuccessMessage("");
    setWarnError("");
    try {
      const res = await analytics.triggerWarnings({ threshold });
      setSuccessMessage(`Successfully dispatched low-attendance warnings to ${res.data.data.count} students.`);
    } catch (err) {
      setWarnError(err.response?.data?.message || "Failed to trigger warnings");
    } finally {
      setSendingWarnings(false);
    }
  };

  return (
    <div>
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-100">Attendance Analytics & Alerts</h1>
          <p className="text-slate-400 mt-2">Identify and monitor students falling below attendance requirements</p>
        </div>
        <div className="flex gap-3">
          <Button
            variant="primary"
            className="gap-2 bg-amber-600 hover:bg-amber-700 text-slate-900 font-bold"
            onClick={handleTriggerWarnings}
            disabled={sendingWarnings || loading}
          >
            <AlertTriangle className="w-4 h-4" />
            {sendingWarnings ? "Sending..." : "Dispatch Warnings"}
          </Button>
          <Button
            variant="secondary"
            className="gap-2"
            onClick={() => {
              setSuccessMessage("");
              setWarnError("");
              alertsHook.execute();
            }}
            disabled={loading}
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </div>
      </div>

      {successMessage && (
        <Alert type="success" className="mb-6">
          {successMessage}
        </Alert>
      )}

      {warnError && (
        <Alert type="error" className="mb-6">
          {warnError}
        </Alert>
      )}

      {error && (
        <Alert type="error" className="mb-6">
          {error.response?.data?.message || error.message || "Failed to load analytics alerts"}
        </Alert>
      )}

      {/* Threshold configuration and search */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <Card className="md:col-span-1">
          <CardHeader>
            <CardTitle>Configure Threshold</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <label className="text-slate-400 text-sm font-medium mb-1 block">
                  Min Attendance Requirement (%)
                </label>
                <div className="flex gap-2">
                  <Input
                    type="number"
                    min="1"
                    max="100"
                    value={threshold}
                    onChange={(e) => setThreshold(Number(e.target.value))}
                  />
                  <span className="flex items-center px-3 rounded-lg bg-slate-800 border border-slate-700 text-slate-400">
                    %
                  </span>
                </div>
              </div>
              <p className="text-xs text-slate-500">
                Students with overall attendance strictly below this percentage will be flagged.
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle>Filter Flagged Students</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <label className="text-slate-400 text-sm font-medium mb-1 block">Search</label>
                <div className="relative">
                  <Input
                    placeholder="Search by name, roll number, or department..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                  <div className="absolute right-3 top-3.5 text-slate-500">
                    <Search className="w-4 h-4" />
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Warning summary & detailed alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Department-wise Warning Counts */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle>Department Warnings</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="text-center py-8">
                <div className="w-8 h-8 border-4 border-slate-700 border-t-amber-500 rounded-full animate-spin mx-auto mb-3" />
                <p className="text-slate-400">Loading department status...</p>
              </div>
            ) : data.departmentWarnings.length === 0 ? (
              <div className="text-center py-8 text-slate-500">No warnings in any department.</div>
            ) : (
              <div className="space-y-4">
                {data.departmentWarnings.map((dw) => (
                  <div
                    key={dw.code}
                    className="flex justify-between items-center p-3 rounded-lg bg-slate-800/50 border border-slate-800"
                  >
                    <div>
                      <span className="font-semibold text-slate-100">{dw.code}</span>
                      <p className="text-xs text-slate-400">Department Code</p>
                    </div>
                    <span className="px-3 py-1 bg-red-950/40 border border-red-500/30 text-red-400 font-bold rounded-full text-sm">
                      {dw.count} flagged
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Flagged Students List */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-red-500" />
              Flagged Students ({filteredStudents.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="text-center py-12">
                <div className="w-8 h-8 border-4 border-slate-700 border-t-red-500 rounded-full animate-spin mx-auto mb-3" />
                <p className="text-slate-400">Analyzing attendance logs...</p>
              </div>
            ) : filteredStudents.length === 0 ? (
              <div className="text-center py-12 text-slate-400">
                <Percent className="w-12 h-12 mx-auto mb-3 opacity-30" />
                <p>No students match the criteria.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-slate-800 text-left">
                      <th className="px-4 py-3 text-sm font-semibold text-slate-300">Roll Number</th>
                      <th className="px-4 py-3 text-sm font-semibold text-slate-300">Name</th>
                      <th className="px-4 py-3 text-sm font-semibold text-slate-300">Department</th>
                      <th className="px-4 py-3 text-right text-sm font-semibold text-slate-300">Attendance</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredStudents.map((s) => (
                      <tr key={s._id} className="border-b border-slate-800 hover:bg-slate-800/30">
                        <td className="px-4 py-3 font-semibold text-cyan-400">{s.rollNumber}</td>
                        <td className="px-4 py-3 text-slate-100">
                          {s.firstName} {s.lastName}
                        </td>
                        <td className="px-4 py-3 text-slate-400">{s.departmentName || s.departmentCode}</td>
                        <td className="px-4 py-3 text-right">
                          <span className="text-red-400 font-bold">{s.percentage}%</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default AttendanceAnalytics;

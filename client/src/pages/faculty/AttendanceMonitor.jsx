import React, { useEffect, useState } from "react";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
} from "../../components/Card";
import { session, attendance } from "../../api/endpoints";
import Button from "../../components/Button";

export default function AttendanceMonitor() {
  const [sessions, setSessions] = useState([]);
  const [selected, setSelected] = useState(null);
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadSessions();
  }, []);

  const loadSessions = async () => {
    try {
      const res = await session.listSessions({ limit: 50, status: "OPEN" });
      setSessions(res.data.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  const loadRecords = async () => {
    if (!selected) return;
    setLoading(true);
    try {
      const res = await attendance.listRecords({
        sessionId: selected._id,
        limit: 200,
      });
      setRecords(res.data.data || []);
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  };

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-slate-100">
          Attendance Monitor
        </h1>
        <p className="text-slate-400">
          Monitor student attendance for open sessions
        </p>
      </div>

      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Session</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-3">
            <select
              className="px-4 py-2.5 rounded bg-slate-900"
              onChange={(e) =>
                setSelected(sessions.find((s) => s._id === e.target.value))
              }
            >
              <option value="">Select session</option>
              {sessions.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.course?.name} • {s.section}
                </option>
              ))}
            </select>
            <Button onClick={loadRecords} disabled={!selected}>
              Load Records
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                setRecords([]);
                setSelected(null);
              }}
            >
              Clear
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Records</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-slate-400">Loading...</div>
          ) : records.length === 0 ? (
            <div className="text-slate-400">No records</div>
          ) : (
            <div className="space-y-3">
              {records.map((r) => (
                <div
                  key={r._id}
                  className="flex items-center justify-between p-3 bg-slate-800/50 rounded"
                >
                  <div>
                    <p className="font-medium text-slate-100">
                      {r.enrollment?.studentName || r.student}
                    </p>
                    <p className="text-sm text-slate-400">
                      {new Date(r.recordedAt).toLocaleString()}
                    </p>
                  </div>
                  <div className="text-sm">
                    <span
                      className={`px-3 py-1 rounded-full ${r.status === "PRESENT" ? "bg-green-600/20 text-green-400" : "bg-red-600/20 text-red-400"}`}
                    >
                      {r.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

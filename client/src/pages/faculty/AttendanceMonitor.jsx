import React, { useEffect, useState, useRef } from "react";
import { io } from "socket.io-client";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
} from "../../components/Card";
import { session, attendance } from "../../api/endpoints";
import Button from "../../components/Button";
import Alert from "../../components/Alert";

export default function AttendanceMonitor() {
  const [sessions, setSessions] = useState([]);
  const [selected, setSelected] = useState(null);
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(false);
  const [connected, setConnected] = useState(false);

  const socketRef = useRef(null);
  const selectedRef = useRef(selected);

  // Keep a ref of selected session to check in socket events without stale closures
  useEffect(() => {
    selectedRef.current = selected;
  }, [selected]);

  useEffect(() => {
    loadSessions();

    // Setup Socket.io connection
    const apiURL = import.meta.env.VITE_API_URL || "http://localhost:5000/api/v1";
    const socketURL = apiURL.replace(/\/api\/v1\/?$/, "");
    const token = localStorage.getItem("accessToken");

    const socket = io(socketURL, {
      auth: { token },
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
    });

    socketRef.current = socket;

    socket.on("connect", () => {
      setConnected(true);
      // Re-join session room if a session is currently selected
      if (selectedRef.current) {
        socket.emit("join-session", selectedRef.current._id);
      }
    });

    socket.on("disconnect", () => {
      setConnected(false);
    });

    socket.on("connect_error", (error) => {
      console.error("Socket connection error:", error);
      setConnected(false);
    });

    // Listen to real-time events
    socket.on("attendance:created", (record) => {
      const currentSelected = selectedRef.current;
      if (!currentSelected) return;

      const recordSessionId = record.attendanceSession?._id || record.attendanceSession;
      if (recordSessionId === currentSelected._id) {
        setRecords((prev) => {
          const exists = prev.some((r) => r._id === record._id);
          if (exists) return prev;
          return [record, ...prev];
        });
      }
    });

    socket.on("session:closed", (sessionObj) => {
      const currentSelected = selectedRef.current;
      if (currentSelected && sessionObj._id === currentSelected._id) {
        setSelected(null);
        setRecords([]);
        loadSessions();
      }
    });

    socket.on("session:cancelled", (sessionObj) => {
      const currentSelected = selectedRef.current;
      if (currentSelected && sessionObj._id === currentSelected._id) {
        setSelected(null);
        setRecords([]);
        loadSessions();
      }
    });

    return () => {
      if (socket) {
        socket.disconnect();
      }
    };
  }, []);

  const loadSessions = async () => {
    try {
      const res = await session.listSessions({ limit: 100 });
      setSessions(res.data.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  const handleSelectSession = async (sessionId) => {
    const prevSelected = selected;
    const nextSelected = sessions.find((s) => s._id === sessionId) || null;

    // Manage room subscription
    if (socketRef.current) {
      if (prevSelected) {
        socketRef.current.emit("leave-session", prevSelected._id);
      }
      if (nextSelected) {
        socketRef.current.emit("join-session", nextSelected._id);
      }
    }

    setSelected(nextSelected);
    setRecords([]);
    
    if (nextSelected) {
      setLoading(true);
      try {
        const res = await attendance.listRecords({
          sessionId: nextSelected._id,
          limit: 200,
        });
        setRecords(res.data.data || []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
  };

  const handleUpdateStatus = async (recordId, newStatus) => {
    try {
      await attendance.updateRecord(recordId, {
        status: newStatus,
        reason: "Faculty manual correction",
      });
      setRecords((prev) =>
        prev.map((r) => (r._id === recordId ? { ...r, status: newStatus } : r))
      );
    } catch (err) {
      alert(err.response?.data?.message || "Failed to update record status");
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
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-100">
            Attendance Monitor
          </h1>
          <p className="text-slate-400">
            Monitor student attendance in real-time
          </p>
        </div>
        
        {/* Socket connection indicator */}
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-sm">
          <span className={`w-2 h-2 rounded-full ${connected ? "bg-green-500 animate-pulse" : "bg-red-500"}`}></span>
          <span className="text-slate-300">
            {connected ? "Live Connected" : "Disconnected (Reconnecting...)"}
          </span>
        </div>
      </div>

      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Session Selection</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-3">
            <select
              className="px-4 py-2.5 rounded bg-slate-900 border border-slate-700 text-slate-100 focus:outline-none focus:border-cyan-500"
              value={selected?._id || ""}
              onChange={(e) => handleSelectSession(e.target.value)}
            >
              <option value="">Select session</option>
              {sessions.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.course?.name || s.course?.title || "Session"} • {s.section} ({s.status})
                </option>
              ))}
            </select>
            <Button onClick={loadRecords} disabled={!selected || loading}>
              Load Records
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                if (socketRef.current && selected) {
                  socketRef.current.emit("leave-session", selected._id);
                }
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
          <CardTitle>Live Records Queue ({records.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8">
              <div className="w-8 h-8 border-4 border-slate-700 border-t-cyan-500 rounded-full animate-spin mx-auto mb-3" />
              <p className="text-slate-400">Fetching records...</p>
            </div>
          ) : records.length === 0 ? (
            <div className="text-center py-8 text-slate-500">No attendance records found yet. Waiting for live events...</div>
          ) : (
            <div className="space-y-3">
              {records.map((r) => {
                // Safely resolve student name
                const studentName = r.student?.user
                  ? `${r.student.user.firstName} ${r.student.user.lastName}`
                  : (r.enrollment?.studentName || r.student?.rollNumber || r.student || "Unknown Student");
                const rollNumber = r.student?.rollNumber || "";

                return (
                  <div
                    key={r._id}
                    className="flex items-center justify-between p-4 bg-slate-800/40 border border-slate-800 rounded-xl hover:bg-slate-800/60 transition-all duration-200"
                  >
                    <div>
                      <p className="font-semibold text-slate-100">
                        {studentName} {rollNumber && <span className="text-xs text-cyan-400 font-mono ml-2">({rollNumber})</span>}
                      </p>
                      <p className="text-xs text-slate-500 mt-1">
                        {new Date(r.recordedAt).toLocaleString()}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <select
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-900 border focus:outline-none focus:border-cyan-500 cursor-pointer ${
                          r.status === "PRESENT"
                            ? "text-green-400 border-green-500/30"
                            : r.status === "ABSENT"
                            ? "text-red-400 border-red-500/30"
                            : r.status === "LATE"
                            ? "text-yellow-400 border-yellow-500/30"
                            : "text-slate-300 border-slate-700"
                        }`}
                        value={r.status}
                        onChange={(e) => handleUpdateStatus(r._id, e.target.value)}
                      >
                        <option value="PRESENT">PRESENT</option>
                        <option value="ABSENT">ABSENT</option>
                        <option value="LATE">LATE</option>
                        <option value="EXCUSED">EXCUSED</option>
                        <option value="ON_LEAVE">ON LEAVE</option>
                      </select>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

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
  const [failedAttempts, setFailedAttempts] = useState([]);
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

    socket.on("attendance:failed", (record) => {
      const currentSelected = selectedRef.current;
      if (!currentSelected) return;

      const recordSessionId = record.attendanceSession?._id || record.attendanceSession;
      if (recordSessionId === currentSelected._id) {
        setFailedAttempts((prev) => {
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
    setFailedAttempts([]);
    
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
                setFailedAttempts([]);
                setSelected(null);
              }}
            >
              Clear
            </Button>
          </div>
        </CardContent>
      </Card>

      {selected && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
          <Card className="bg-slate-900/40 border border-slate-800">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-slate-400 text-sm font-medium">Present Students</p>
                  <p className="text-3xl font-bold text-green-400 mt-2">
                    {records.filter(r => r.status === "PRESENT").length}
                  </p>
                </div>
                <div className="w-12 h-12 bg-green-500/10 rounded-xl flex items-center justify-center border border-green-500/20">
                  <span className="text-green-400 text-lg font-bold">✔</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-slate-900/40 border border-slate-800">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-slate-400 text-sm font-medium">Late Check-ins</p>
                  <p className="text-3xl font-bold text-yellow-400 mt-2">
                    {records.filter(r => r.status === "LATE").length}
                  </p>
                </div>
                <div className="w-12 h-12 bg-yellow-500/10 rounded-xl flex items-center justify-center border border-yellow-500/20">
                  <span className="text-yellow-400 text-lg font-bold">⏳</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-slate-900/40 border border-slate-800">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-slate-400 text-sm font-medium">Proxy & Geofence Alerts</p>
                  <p className={`text-3xl font-bold mt-2 ${failedAttempts.length > 0 ? "text-red-400 animate-pulse" : "text-slate-400"}`}>
                    {failedAttempts.length}
                  </p>
                </div>
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center border ${failedAttempts.length > 0 ? "bg-red-500/20 border-red-500/30 text-red-400" : "bg-slate-800/40 border-slate-700 text-slate-500"}`}>
                  <span className="text-lg font-bold">⚠️</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {selected && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Live Records Queue */}
          <div className="lg:col-span-2">
            <Card className="bg-slate-900/40 border border-slate-800">
              <CardHeader className="border-b border-slate-800/60 pb-4">
                <CardTitle className="flex items-center gap-2 text-slate-200">
                  <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping"></span>
                  Real-Time Attendance Feed ({records.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-6">
                {loading ? (
                  <div className="text-center py-12">
                    <div className="w-8 h-8 border-4 border-slate-700 border-t-cyan-500 rounded-full animate-spin mx-auto mb-3" />
                    <p className="text-slate-400 text-sm">Fetching records...</p>
                  </div>
                ) : records.length === 0 ? (
                  <div className="text-center py-12 text-slate-500 italic">
                    No successful check-ins yet. Waiting for students to scan...
                  </div>
                ) : (
                  <div className="space-y-3 max-h-[500px] overflow-y-auto pr-2">
                    {records.map((r) => {
                      const studentName = r.student?.user
                        ? `${r.student.user.firstName} ${r.student.user.lastName}`
                        : (r.enrollment?.studentName || r.student?.rollNumber || r.student || "Unknown Student");
                      const rollNumber = r.student?.rollNumber || "";

                      return (
                        <div
                          key={r._id}
                          className="flex items-center justify-between p-4 bg-slate-950/40 border border-slate-800/80 rounded-xl hover:border-slate-700 transition-all duration-300 animate-slide-in"
                        >
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-green-500/10 border border-green-500/20 flex items-center justify-center">
                              <span className="text-green-400 text-xs">✓</span>
                            </div>
                            <div>
                              <p className="font-semibold text-slate-200">
                                {studentName} {rollNumber && <span className="text-xs text-cyan-400 font-mono ml-2">({rollNumber})</span>}
                              </p>
                              <p className="text-[10px] text-slate-500 mt-1">
                                Verified via Face & GPS • {new Date(r.recordedAt).toLocaleTimeString()}
                              </p>
                            </div>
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

          {/* Proxy & Failure Alerts Feed */}
          <div className="lg:col-span-1">
            <Card className="bg-slate-900/40 border border-slate-800">
              <CardHeader className="border-b border-red-900/20 pb-4">
                <CardTitle className="flex items-center gap-2 text-red-400">
                  <span>🚨</span> Proxy Detection &amp; Errors
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-6">
                {failedAttempts.length === 0 ? (
                  <div className="text-center py-12 text-slate-500 italic text-sm">
                    No proxy attempts or location verification errors detected.
                  </div>
                ) : (
                  <div className="space-y-3 max-h-[500px] overflow-y-auto pr-2">
                    {failedAttempts.map((f, idx) => {
                      const studentName = f.student?.user
                        ? `${f.student.user.firstName} ${f.student.user.lastName}`
                        : (f.student?.rollNumber || "Unknown Student");
                      const rollNumber = f.student?.rollNumber || "";

                      return (
                        <div
                          key={idx}
                          className="p-4 bg-red-950/20 border border-red-900/30 rounded-xl hover:border-red-900/60 transition-all duration-300 animate-pulse"
                        >
                          <div className="flex items-start justify-between">
                            <div>
                              <p className="font-semibold text-red-200 text-sm">
                                {studentName}
                              </p>
                              {rollNumber && (
                                <p className="text-xs text-red-400/80 font-mono mt-0.5">
                                  {rollNumber}
                                </p>
                              )}
                            </div>
                            <span className="px-1.5 py-0.5 bg-red-900/30 text-red-400 text-[10px] font-bold rounded">
                              PROXY RISK
                            </span>
                          </div>
                          <div className="mt-3 space-y-1.5 text-xs text-slate-400">
                            {f.failureReasons?.map((reason, rIdx) => (
                              <div key={rIdx} className="flex items-center gap-1.5 text-red-300/90">
                                <span>•</span>
                                <span>
                                  {reason === "GPS_DISTANCE" && "GPS Coordinate Out of Bounds"}
                                  {reason === "FACE_MATCH" && "Face Verification Unrecognized"}
                                  {reason === "LIVENESS" && "Liveness Check Failed"}
                                </span>
                              </div>
                            ))}
                            {f.gps && (
                              <p className="text-[10px] text-slate-500">
                                Distance: {Math.round(f.gps.distanceMeters)}m from geofence boundary.
                              </p>
                            )}
                          </div>
                          <p className="text-[9px] text-slate-600 mt-2 text-right">
                            {new Date(f.recordedAt).toLocaleTimeString()}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}

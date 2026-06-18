import React, { useState, useEffect } from "react";
import { BarChart3, BookOpen, Clock, Users, Calendar, Bell, FileText, ChevronRight, Camera, MapPin, Shield, Activity, ShieldCheck, ShieldAlert } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "../../components/Card";
import Button from "../../components/Button";
import { enrollment, attendance, timetable, odLeave, face, session } from "../../api/endpoints";
import useAuthStore from "../../store/authStore";
import apiClient from "../../api/client";
import { useNavigate } from "react-router-dom";

const StudentDashboard = () => {
  const user = useAuthStore((state) => state.user);
  const navigate = useNavigate();

  const [enrolledCourses, setEnrolledCourses] = useState([]);
  const [attendanceRecords, setAttendanceRecords] = useState([]);
  const [timetableSlots, setTimetableSlots] = useState([]);
  const [leaveRequests, setLeaveRequests] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [isFaceEnrolled, setIsFaceEnrolled] = useState(false);
  const [activeAttendanceSession, setActiveAttendanceSession] = useState(null);
  const [permissions, setPermissions] = useState({
    camera: "prompt",
    gps: "prompt"
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (user?.studentProfile) {
      loadDashboardData();
      checkPermissions();
    }
  }, [user]);

  const checkPermissions = async () => {
    try {
      if (navigator.permissions) {
        const camPerm = await navigator.permissions.query({ name: "camera" });
        const gpsPerm = await navigator.permissions.query({ name: "geolocation" });
        setPermissions({
          camera: camPerm.state,
          gps: gpsPerm.state
        });
        camPerm.onchange = () => setPermissions(p => ({ ...p, camera: camPerm.state }));
        gpsPerm.onchange = () => setPermissions(p => ({ ...p, gps: gpsPerm.state }));
      }
    } catch (e) {
      console.warn("Permissions API not fully supported", e);
    }
  };

  const loadDashboardData = async () => {
    setLoading(true);
    setError(null);
    try {
      const studentId = user.studentProfile?._id || user.studentProfile;
      const [enrollRes, attendanceRes, timetableRes, odRes, notifRes, faceRes, sessionRes] = await Promise.all([
        enrollment.listEnrollments({ student: studentId, limit: 100 }),
        attendance.listRecords({ student: studentId, limit: 100 }),
        timetable.getMyTimetable(),
        odLeave.listRequests({ limit: 100 }),
        apiClient.get("/notifications"),
        face.listProfiles({ ownerId: studentId }),
        session.listSessions({ status: "OPEN", limit: 1 })
      ]);

      setEnrolledCourses(enrollRes.data?.data || []);
      setAttendanceRecords(attendanceRes.data?.data || []);
      setTimetableSlots(timetableRes.data?.data || []);
      setLeaveRequests(odRes.data?.data || []);
      setNotifications(notifRes.data?.data || []);
      setIsFaceEnrolled(faceRes.data?.data && faceRes.data.data.length > 0);
      setActiveAttendanceSession(sessionRes.data?.data?.[0] || null);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load student dashboard data.");
    } finally {
      setLoading(false);
    }
  };

  // Compute stats
  const totalClasses = attendanceRecords.length;
  const presentCount = attendanceRecords.filter((r) => r.status === "PRESENT" || r.status === "LATE").length;
  const leaveCount = attendanceRecords.filter((r) => r.status === "ON_LEAVE").length;
  const attendanceRate = totalClasses > 0 ? Math.round(((presentCount + leaveCount) / totalClasses) * 100) : 100;

  // Filter today's timetable slots
  const daysOfWeek = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const todayName = daysOfWeek[new Date().getDay()];
  const todaySlots = timetableSlots.filter(
    (slot) => slot.dayOfWeek?.toLowerCase() === todayName.toLowerCase()
  );

  const studentProfile = user?.studentProfile;
  const programName = typeof studentProfile === "object" ? (studentProfile?.program?.name || studentProfile?.programCode || null) : null;
  const currentSemester = typeof studentProfile === "object" ? studentProfile?.currentSemester : null;
  const section = typeof studentProfile === "object" ? studentProfile?.section : null;
  const rollNumber = typeof studentProfile === "object" ? studentProfile?.rollNumber : null;

  return (
    <div className="space-y-8 animate-fade-in font-sans">
      {/* Header section */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 pb-4 border-b border-slate-800/60">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-white">
            Welcome back, {user?.firstName || user?.name}!
          </h1>
          <p className="text-slate-400 mt-1 text-sm flex items-center gap-2">
            <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            Your academic overview for today
          </p>
        </div>
        <div className="flex items-center gap-3 w-full md:w-auto">
          <Button 
            onClick={() => navigate("/student/mark")} 
            variant="primary" 
            className="flex-1 md:flex-none font-bold px-6 py-2.5 rounded-xl transition-all"
          >
            Mark Attendance
          </Button>
          <Button 
            onClick={loadDashboardData} 
            variant="secondary"
            className="bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700/50 text-slate-300 px-4 py-2.5 rounded-xl transition-all"
          >
            Refresh
          </Button>
        </div>
      </div>

      {/* Student Profile Context Bar */}
      {(programName || currentSemester || section || rollNumber) && (
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-400 py-3 px-4 bg-slate-900/40 border border-slate-800/60 rounded-xl">
          {programName && (
            <span className="flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 text-slate-600" />
              <span className="text-slate-300 font-medium">{programName}</span>
            </span>
          )}
          {currentSemester && (
            <span className="flex items-center gap-1.5">
              <span className="text-slate-600">Semester</span>
              <span className="text-slate-300 font-semibold">{currentSemester}</span>
            </span>
          )}
          {section && (
            <span className="flex items-center gap-1.5">
              <span className="text-slate-600">Section</span>
              <span className="text-slate-300 font-semibold">{section}</span>
            </span>
          )}
          {rollNumber && (
            <span className="flex items-center gap-1.5">
              <span className="text-slate-600">Roll No.</span>
              <span className="text-slate-300 font-semibold">{rollNumber}</span>
            </span>
          )}
        </div>
      )}

      {/* Smart Attendance Status Dashboard Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 bg-slate-900/40 border border-slate-800/80 p-6 rounded-2xl shadow-xl backdrop-blur-md relative overflow-hidden">
        {/* Decorative corner glow */}
        <div className="absolute top-0 right-0 w-32 h-32 bg-cyan-500/5 blur-[80px] pointer-events-none" />

        <div className="flex items-center gap-4 sm:border-r border-slate-800/60 last:border-0 pr-4">
          <div className={`w-12 h-12 rounded-xl flex items-center justify-center transition-all ${isFaceEnrolled ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shadow-[0_0_15px_rgba(16,185,129,0.08)]' : 'bg-amber-500/10 text-amber-400 border border-amber-500/20 animate-pulse'}`}>
            {isFaceEnrolled ? <ShieldCheck className="w-6 h-6" /> : <ShieldAlert className="w-6 h-6" />}
          </div>
          <div>
            <p className="text-[10px] uppercase font-bold tracking-widest text-slate-500">Biometrics</p>
            <div className="flex items-center gap-2 mt-1">
              <span className={`text-sm font-semibold ${isFaceEnrolled ? 'text-emerald-400' : 'text-amber-400'}`}>
                {isFaceEnrolled ? "Registered" : "Not Registered"}
              </span>
              {!isFaceEnrolled && (
                <button onClick={() => navigate("/student/enroll-face")} className="text-xs text-cyan-400 hover:text-cyan-300 font-bold underline transition-colors">
                  Register
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4 lg:border-r border-slate-800/60 last:border-0 pr-4">
          <div className={`w-12 h-12 rounded-xl flex items-center justify-center transition-all ${permissions.camera === 'granted' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : permissions.camera === 'denied' ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20' : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'}`}>
            <Camera className="w-6 h-6" />
          </div>
          <div>
            <p className="text-[10px] uppercase font-bold tracking-widest text-slate-500">Camera Access</p>
            <p className={`text-sm font-semibold mt-1 ${permissions.camera === 'granted' ? 'text-emerald-400' : permissions.camera === 'denied' ? 'text-rose-400' : 'text-amber-400'}`}>
              {permissions.camera === 'granted' ? 'Allowed' : permissions.camera === 'denied' ? 'Blocked' : 'Requesting'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 sm:border-r border-slate-800/60 last:border-0 pr-4">
          <div className={`w-12 h-12 rounded-xl flex items-center justify-center transition-all ${permissions.gps === 'granted' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : permissions.gps === 'denied' ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20' : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'}`}>
            <MapPin className="w-6 h-6" />
          </div>
          <div>
            <p className="text-[10px] uppercase font-bold tracking-widest text-slate-500">Geofence (GPS)</p>
            <p className={`text-sm font-semibold mt-1 ${permissions.gps === 'granted' ? 'text-emerald-400' : permissions.gps === 'denied' ? 'text-rose-400' : 'text-amber-400'}`}>
              {permissions.gps === 'granted' ? 'Active' : permissions.gps === 'denied' ? 'Blocked' : 'Requesting'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 pr-4">
          <div className={`w-12 h-12 rounded-xl flex items-center justify-center transition-all ${activeAttendanceSession ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 animate-pulse shadow-[0_0_15px_rgba(6,182,212,0.08)]' : 'bg-slate-800/40 border border-slate-700/30 text-slate-500'}`}>
            <Activity className="w-6 h-6" />
          </div>
          <div>
            <p className="text-[10px] uppercase font-bold tracking-widest text-slate-500">Active Session</p>
            <div className="flex items-center gap-2 mt-1">
              <span className={`text-sm font-semibold truncate max-w-[120px] ${activeAttendanceSession ? 'text-cyan-400' : 'text-slate-400'}`}>
                {activeAttendanceSession ? `${activeAttendanceSession.course?.name || activeAttendanceSession.course?.title || 'Open'}` : "None Active"}
              </span>
              {activeAttendanceSession && (
                <button onClick={() => navigate("/student/mark")} className="text-[10px] bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold px-2 py-0.5 rounded transition-all">
                  Join
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
      {/* Stats Counter Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="bg-gradient-to-br from-slate-900/60 to-slate-900/20 border-slate-800/80 hover:border-cyan-500/40 transition-all duration-300 hover:shadow-xl hover:shadow-cyan-500/5 hover:translate-y-[-2px] group col-span-1">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-400 text-xs font-semibold tracking-wider uppercase">Your Attendance Rate</p>
                <p className={`text-3.5xl font-extrabold mt-3 tracking-tight ${attendanceRate >= 75 ? "text-cyan-400" : "text-rose-400"}`}>
                  {loading ? "—" : `${attendanceRate}%`}
                </p>
                {!loading && (
                  <div className="w-full bg-slate-800/60 h-1.5 rounded-full mt-3 overflow-hidden border border-slate-700/30">
                    <div 
                      className={`h-full rounded-full transition-all duration-500 ${attendanceRate >= 75 ? "bg-cyan-500" : "bg-rose-500"}`}
                      style={{ width: `${Math.min(attendanceRate, 100)}%` }}
                    />
                  </div>
                )}
              </div>
              <div className="w-12 h-12 bg-cyan-600/10 border border-cyan-500/20 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform duration-300 shrink-0">
                <BarChart3 className="w-6 h-6 text-cyan-400" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-slate-900/60 to-slate-900/20 border-slate-800/80 hover:border-emerald-500/40 transition-all duration-300 hover:shadow-xl hover:shadow-emerald-500/5 hover:translate-y-[-2px] group col-span-1">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-400 text-xs font-semibold tracking-wider uppercase">Verification Status</p>
                <p className="text-xl font-extrabold text-emerald-400 mt-3 tracking-tight">
                  {isFaceEnrolled ? "Fully Configured" : "Face ID Required"}
                </p>
                <p className="text-[10px] text-slate-500 mt-3">
                  {isFaceEnrolled ? "Your biometric data is active and ready for verification" : "Please register your face to mark attendance"}
                </p>
              </div>
              <div className="w-12 h-12 bg-emerald-600/10 border border-emerald-500/20 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform duration-300 shrink-0">
                <ShieldCheck className="w-6 h-6 text-emerald-400" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions Panel */}
      <Card className="bg-slate-900/30 border-slate-800/80 backdrop-blur-md">
        <CardHeader>
          <CardTitle>Attendance Quick Actions</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Button
            onClick={() => navigate("/student/enroll-face")}
            variant="secondary"
            className="w-full bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700 py-3 rounded-xl transition-all"
          >
            Go to Face Enrollment
          </Button>
          <Button
            onClick={() => navigate("/student/mark")}
            variant="primary"
            className="w-full py-3 rounded-xl transition-all font-bold"
          >
            Mark Attendance
          </Button>
          <Button
            onClick={() => navigate("/student/attendance")}
            variant="secondary"
            className="w-full bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700 py-3 rounded-xl transition-all"
          >
            View History
          </Button>
        </CardContent>
      </Card>
    </div>
  );
};

export default StudentDashboard;

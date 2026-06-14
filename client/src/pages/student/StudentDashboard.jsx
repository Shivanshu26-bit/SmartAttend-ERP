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

      {error && (
        <div className="p-4 bg-rose-950/30 border border-rose-900/50 text-rose-400 rounded-2xl text-sm animate-shake">
          {error}
        </div>
      )}

      {/* Low Attendance Cutoff Warning Banner */}
      {!loading && attendanceRate < 75 && (
        <div className="p-5 bg-gradient-to-r from-rose-950/30 via-slate-900/40 to-rose-950/30 border border-rose-900/40 text-rose-300 rounded-2xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4 shadow-lg shadow-rose-950/5 hover:border-rose-500/30 transition-all duration-300">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400 shrink-0">
              <ShieldAlert className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <h4 className="font-extrabold text-white text-base">Attendance Cutoff Warning</h4>
              <p className="text-xs text-slate-405 mt-1 leading-relaxed">
                Your current attendance rate is <strong className="text-rose-400 font-bold">{attendanceRate}%</strong>, which is below the university's mandatory <strong className="text-white font-bold">75%</strong> requirement. You are at risk of exam debarment. Please submit OD/Duty Leave requests or attend upcoming lectures to regularize.
              </p>
            </div>
          </div>
          <Button
            onClick={() => navigate("/student/od-requests/new")}
            variant="primary"
            className="bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs py-2.5 px-4 rounded-xl shrink-0 transition-all shadow-md shadow-rose-600/10"
          >
            Apply Duty Leave / OD
          </Button>
        </div>
      )}

      {/* Stats Counter Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="bg-gradient-to-br from-slate-900/60 to-slate-900/20 border-slate-800/80 hover:border-cyan-500/40 transition-all duration-300 hover:shadow-xl hover:shadow-cyan-500/5 hover:translate-y-[-2px] group">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-400 text-xs font-semibold tracking-wider uppercase">Attendance Rate</p>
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

        <Card className="bg-gradient-to-br from-slate-900/60 to-slate-900/20 border-slate-800/80 hover:border-emerald-500/40 transition-all duration-300 hover:shadow-xl hover:shadow-emerald-500/5 hover:translate-y-[-2px] group">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-400 text-xs font-semibold tracking-wider uppercase">Enrolled Subjects</p>
                <p className="text-3.5xl font-extrabold text-emerald-400 mt-3 tracking-tight">{loading ? "—" : enrolledCourses.length}</p>
                {!loading && (
                  <p className="text-[10px] text-slate-500 mt-3 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-505" />
                    Active course credits registered
                  </p>
                )}
              </div>
              <div className="w-12 h-12 bg-emerald-600/10 border border-emerald-500/20 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform duration-300 shrink-0">
                <BookOpen className="w-6 h-6 text-emerald-400" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-slate-900/60 to-slate-900/20 border-slate-800/80 hover:border-blue-500/40 transition-all duration-300 hover:shadow-xl hover:shadow-blue-500/5 hover:translate-y-[-2px] group">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-400 text-xs font-semibold tracking-wider uppercase">Classes Today</p>
                <p className="text-3.5xl font-extrabold text-blue-400 mt-3 tracking-tight">{loading ? "—" : todaySlots.length}</p>
                {!loading && (
                  <p className="text-[10px] text-slate-500 mt-3 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-505" />
                    Lectures scheduled for today
                  </p>
                )}
              </div>
              <div className="w-12 h-12 bg-blue-600/10 border border-blue-500/20 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform duration-300 shrink-0">
                <Clock className="w-6 h-6 text-blue-400" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-slate-900/60 to-slate-900/20 border-slate-800/80 hover:border-purple-500/40 transition-all duration-300 hover:shadow-xl hover:shadow-purple-500/5 hover:translate-y-[-2px] group">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-400 text-xs font-semibold tracking-wider uppercase">Leave Requests</p>
                <p className="text-3.5xl font-extrabold text-purple-400 mt-3 tracking-tight">{loading ? "—" : leaveRequests.length}</p>
                {!loading && (
                  <p className="text-[10px] text-slate-500 mt-3 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-purple-505" />
                    Submitted OD / Duty requests
                  </p>
                )}
              </div>
              <div className="w-12 h-12 bg-purple-600/10 border border-purple-500/20 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform duration-300 shrink-0">
                <FileText className="w-6 h-6 text-purple-400" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Timetable Panel */}
        <Card className="lg:col-span-2 bg-slate-900/30 border-slate-800/80 backdrop-blur-md">
          <CardHeader className="flex flex-row justify-between items-center pb-4 border-b border-slate-800/40">
            <div>
              <CardTitle className="text-lg font-bold text-white">Today's Lectures</CardTitle>
              <p className="text-xs text-slate-400 mt-0.5">{todayName}</p>
            </div>
            <Button 
              onClick={() => navigate("/student/timetable")} 
              variant="secondary" 
              size="sm" 
              className="text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold rounded-lg border border-slate-750 px-3 py-1.5 transition-colors"
            >
              Full Timetable
            </Button>
          </CardHeader>
          <CardContent className="pt-6">
            {loading ? (
              <div className="text-center py-12 text-slate-400 animate-pulse">Loading timetable...</div>
            ) : todaySlots.length === 0 ? (
              <div className="text-center py-16 text-slate-500 italic">No classes scheduled for today. Enjoy!</div>
            ) : (
              <div className="space-y-4">
                {todaySlots
                  .sort((a, b) => (a.slotNumber || 0) - (b.slotNumber || 0))
                  .map((slot) => (
                    <div key={slot._id} className="flex justify-between items-center p-4 bg-slate-900/50 hover:bg-slate-900/80 rounded-2xl border border-slate-800/80 transition-colors group">
                      <div>
                        <div className="font-semibold text-slate-200 group-hover:text-cyan-400 transition-colors flex items-center gap-2">
                          <span className="inline-block w-2 h-2 rounded bg-cyan-500" />
                          Slot {slot.slotNumber}: {slot.course?.name || slot.course?.title || "N/A"}
                        </div>
                        <div className="text-xs text-slate-400 mt-2 ml-4">
                          Room: <strong className="text-slate-350">{slot.roomNumber || "N/A"}</strong> • Faculty: <strong className="text-slate-350">{slot.faculty?.user ? `Dr. ${slot.faculty.user.firstName} ${slot.faculty.user.lastName}` : "Faculty"}</strong>
                        </div>
                      </div>
                      <span className="px-3 py-1 bg-cyan-950/40 border border-cyan-800/40 text-cyan-400 font-bold text-[10px] tracking-wider uppercase rounded-full">
                        Section {slot.section || "A"}
                      </span>
                    </div>
                  ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Notifications Panel */}
        <Card className="lg:col-span-1 bg-slate-900/30 border-slate-800/80 backdrop-blur-md">
          <CardHeader className="flex flex-row justify-between items-center pb-4 border-b border-slate-800/40">
            <div>
              <CardTitle className="text-lg font-bold text-white">Notices & Announcements</CardTitle>
              <p className="text-xs text-slate-400 mt-0.5">Important academic updates</p>
            </div>
            <Button 
              onClick={() => navigate("/student/notifications")} 
              variant="secondary" 
              size="sm" 
              className="text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold rounded-lg border border-slate-750 px-3 py-1.5 transition-colors"
            >
              View All
            </Button>
          </CardHeader>
          <CardContent className="pt-6">
            {loading ? (
              <div className="text-center py-12 text-slate-400 animate-pulse">Loading notifications...</div>
            ) : notifications.length === 0 ? (
              <div className="text-center py-16 text-slate-500 italic">No new alerts or warnings.</div>
            ) : (
              <div className="space-y-4">
                {notifications.slice(0, 4).map((notif) => (
                  <div key={notif._id} className="p-4 bg-slate-900/40 hover:bg-slate-900/70 rounded-2xl border border-slate-800/60 flex items-start gap-3.5 transition-colors group">
                    <div className={`p-2 rounded-xl mt-0.5 ${notif.isRead ? "bg-slate-800/40 text-slate-600" : "bg-cyan-500/10 text-cyan-400 border border-cyan-500/20"}`}>
                      <Bell className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className={`text-xs ${notif.isRead ? "text-slate-405" : "text-slate-200 font-bold group-hover:text-cyan-400 transition-colors"}`}>
                        {notif.title}
                      </p>
                      <p className="text-[11px] text-slate-400 mt-1 line-clamp-2 leading-relaxed">{notif.message}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Enrolled Courses / Subjects Panel */}
        <Card className="bg-slate-900/30 border-slate-800/80 backdrop-blur-md">
          <CardHeader className="flex flex-row justify-between items-center pb-4 border-b border-slate-800/40">
            <div>
              <CardTitle className="text-lg font-bold text-white">My Subjects</CardTitle>
              <p className="text-xs text-slate-400 mt-0.5">Current enrollment</p>
            </div>
            <Button 
              onClick={() => navigate("/student/courses")} 
              variant="secondary" 
              size="sm" 
              className="text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold rounded-lg border border-slate-750 px-3 py-1.5 transition-colors"
            >
              View Details
            </Button>
          </CardHeader>
          <CardContent className="pt-6">
            {loading ? (
              <div className="text-center py-8 text-slate-400 animate-pulse">Loading subjects...</div>
            ) : enrolledCourses.length === 0 ? (
              <div className="text-center py-12 text-slate-500 italic">You are not enrolled in any subjects.</div>
            ) : (
              <div className="space-y-4">
                {enrolledCourses.map((e) => (
                  <div key={e._id} className="flex justify-between items-center p-4 bg-slate-900/50 hover:bg-slate-900/80 rounded-2xl border border-slate-800/60 transition-colors">
                    <div>
                      <span className="font-semibold text-slate-100 text-sm">{e.course?.name || e.course?.title || "Subject Name Not Available"}</span>
                      {(e.course?.code) && (
                        <div className="text-xs text-slate-500 mt-0.5">({e.course.code})</div>
                      )}
                    </div>
                    {e.course?.credits && (
                      <span className="px-3 py-1 bg-slate-800 border border-slate-700 text-slate-400 font-semibold text-xs rounded-lg">
                        {e.course.credits} Credits
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Leave Requests Panel */}
        <Card className="bg-slate-900/30 border-slate-800/80 backdrop-blur-md">
          <CardHeader className="flex flex-row justify-between items-center pb-4 border-b border-slate-800/40">
            <div>
              <CardTitle className="text-lg font-bold text-white">Duty Leave & OD Requests</CardTitle>
              <p className="text-xs text-slate-400 mt-0.5">Exceptions overview</p>
            </div>
            <Button 
              onClick={() => navigate("/student/od-requests")} 
              variant="secondary" 
              size="sm" 
              className="text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold rounded-lg border border-slate-750 px-3 py-1.5 transition-colors"
            >
              View History
            </Button>
          </CardHeader>
          <CardContent className="pt-6">
            {loading ? (
              <div className="text-center py-8 text-slate-400 animate-pulse">Loading requests...</div>
            ) : leaveRequests.length === 0 ? (
              <div className="text-center py-12 text-slate-500 italic">No leave or duty requests submitted yet.</div>
            ) : (
              <div className="space-y-4">
                {leaveRequests.slice(0, 4).map((req) => {
                  const statusColors = {
                    PENDING: "text-amber-400 bg-amber-400/10 border-amber-400/20",
                    APPROVED: "text-emerald-400 bg-emerald-400/10 border-emerald-400/20",
                    REJECTED: "text-rose-400 bg-rose-400/10 border-rose-400/20"
                  };
                  return (
                    <div key={req._id} className="flex justify-between items-center p-4 bg-slate-900/50 hover:bg-slate-900/80 rounded-2xl border border-slate-800/60 transition-colors">
                      <div>
                        <span className="font-semibold text-slate-200">
                          {req.academicEvent?.title || req.course?.name || "General Event"}
                        </span>
                        <div className="text-xs text-slate-400 mt-1">
                          Reason: <span className="text-slate-350">{req.reason}</span>
                        </div>
                      </div>
                      <span className={`px-3 py-1 border text-[10px] font-bold tracking-wider uppercase rounded-full ${statusColors[req.status] || "text-slate-400"}`}>
                        {req.status}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default StudentDashboard;

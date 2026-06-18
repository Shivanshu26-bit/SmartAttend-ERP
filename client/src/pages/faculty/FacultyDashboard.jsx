import React, { useState, useEffect } from "react";
import { BarChart3, Clock, Users, Zap, BookOpen, Calendar, FileText, ArrowRight } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "../../components/Card";
import Button from "../../components/Button";
import { session, attendance, courseAllocation, timetable, odLeave } from "../../api/endpoints";
import useAuthStore from "../../store/authStore";
import { useNavigate } from "react-router-dom";

const FacultyDashboard = () => {
  const user = useAuthStore((state) => state.user);
  const navigate = useNavigate();

  const [allocations, setAllocations] = useState([]);
  const [timetableSlots, setTimetableSlots] = useState([]);
  const [pendingODs, setPendingODs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (user?.facultyProfile) {
      loadDashboardData();
    }
  }, [user]);

  const loadDashboardData = async () => {
    setLoading(true);
    setError(null);
    const facultyId = typeof user.facultyProfile === "object" && user.facultyProfile !== null ? user.facultyProfile._id : user.facultyProfile;
    try {
      const [allocRes, timetableRes, odRes] = await Promise.all([
        courseAllocation.listAllocations({ faculty: facultyId, limit: 100 }),
        timetable.listTimetableEntries({ faculty: facultyId, limit: 100 }),
        odLeave.listRequests({ status: "PENDING", limit: 100 }),
      ]);

      setAllocations(allocRes.data?.data || []);
      setTimetableSlots(timetableRes.data?.data || []);
      setPendingODs(odRes.data?.data || []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load dashboard statistics.");
    } finally {
      setLoading(false);
    }
  };

  // Filter today's timetable slots
  const daysOfWeek = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const todayName = daysOfWeek[new Date().getDay()];
  const todaySlots = timetableSlots.filter(
    (slot) => slot.dayOfWeek?.toLowerCase() === todayName.toLowerCase()
  );

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-100">Welcome, Prof. {user?.name || user?.lastName}</h1>
        <p className="text-slate-400 mt-2">K.R. Mangalam University Faculty Dashboard</p>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-900/40 border border-red-500/30 text-red-400 rounded-lg text-sm">
          {error}
        </div>
      )}

      {/* Stats Counters Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        <Card className="bg-gradient-to-br from-slate-900/60 to-slate-900/20 border-slate-800/80 hover:border-cyan-500/40 transition-all duration-300 hover:shadow-xl hover:shadow-cyan-500/5 hover:translate-y-[-2px] group">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-400 text-xs font-semibold tracking-wider uppercase">Assigned Subjects</p>
                <p className="text-3.5xl font-extrabold text-cyan-400 mt-3 tracking-tight">{loading ? "—" : allocations.length}</p>
                {!loading && (
                  <p className="text-[10px] text-slate-500 mt-3 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-cyan-500" />
                    Allocated lecture groups
                  </p>
                )}
              </div>
              <div className="w-12 h-12 bg-cyan-600/10 border border-cyan-500/20 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform duration-300 shrink-0">
                <BookOpen className="w-6 h-6 text-cyan-400" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-slate-900/60 to-slate-900/20 border-slate-800/80 hover:border-emerald-500/40 transition-all duration-300 hover:shadow-xl hover:shadow-emerald-500/5 hover:translate-y-[-2px] group">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-400 text-xs font-semibold tracking-wider uppercase">Live System Status</p>
                <p className="text-xl font-extrabold text-emerald-400 mt-3 tracking-tight">Active</p>
                <p className="text-[10px] text-slate-500 mt-3 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Real-time face verification online
                </p>
              </div>
              <div className="w-12 h-12 bg-emerald-600/10 border border-emerald-500/20 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform duration-300 shrink-0">
                <Clock className="w-6 h-6 text-emerald-400" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quick Launch Panel */}
      <Card className="mb-8 bg-slate-900/30 border-slate-800/80 backdrop-blur-md">
        <CardHeader>
          <CardTitle>Attendance Administration</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Button
            onClick={() => navigate("/faculty/sessions")}
            variant="primary"
            className="w-full py-3 rounded-xl transition-all font-bold"
          >
            Manage Sessions
          </Button>
          <Button
            onClick={() => navigate("/faculty/attendance-monitor")}
            variant="secondary"
            className="w-full bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700 py-3 rounded-xl transition-all"
          >
            Real-time Monitor
          </Button>
          <Button
            onClick={() => navigate("/faculty/reports")}
            variant="secondary"
            className="w-full bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700 py-3 rounded-xl transition-all"
          >
            Attendance Reports
          </Button>
        </CardContent>
      </Card>

      {/* Assigned Subjects & Classes */}
      <Card>
        <CardHeader>
          <CardTitle>Assigned Subjects & Classes</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8 text-slate-400 animate-pulse">Loading subjects...</div>
          ) : allocations.length === 0 ? (
            <div className="text-center py-10">
              <p className="text-slate-400 font-semibold">No Subjects Assigned</p>
              <p className="text-slate-600 text-sm mt-1">No courses have been allocated to you this semester.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {allocations.map((alloc) => (
                <div key={alloc._id} className="p-4 bg-slate-800/40 rounded-xl border border-slate-800 hover:border-slate-700 transition-colors">
                  <div className="flex justify-between items-start gap-3">
                    <div className="flex-1">
                      <p className="font-bold text-slate-100 text-sm leading-snug">
                        {alloc.course?.name || alloc.course?.title || "Subject Name Not Available"}
                      </p>
                      {alloc.course?.code && (
                        <p className="text-xs text-slate-500 mt-0.5">({alloc.course.code})</p>
                      )}
                    </div>
                    <div className="flex flex-col items-end gap-1 shrink-0">
                      <span className="px-2.5 py-0.5 bg-primary-500/10 border border-primary-500/20 text-primary-400 font-semibold text-xs rounded-full">
                        Section {alloc.section}
                      </span>
                      <span className="text-xs text-slate-500">Semester {alloc.semester}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default FacultyDashboard;

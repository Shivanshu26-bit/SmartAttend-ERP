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
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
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
                <p className="text-slate-400 text-xs font-semibold tracking-wider uppercase">Today's Lectures</p>
                <p className="text-3.5xl font-extrabold text-emerald-400 mt-3 tracking-tight">{loading ? "—" : todaySlots.length}</p>
                {!loading && (
                  <p className="text-[10px] text-slate-500 mt-3 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                    Scheduled slots for today
                  </p>
                )}
              </div>
              <div className="w-12 h-12 bg-emerald-600/10 border border-emerald-500/20 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform duration-300 shrink-0">
                <Clock className="w-6 h-6 text-emerald-400" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-slate-900/60 to-slate-900/20 border-slate-800/80 hover:border-purple-500/40 transition-all duration-300 hover:shadow-xl hover:shadow-purple-500/5 hover:translate-y-[-2px] group">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-400 text-xs font-semibold tracking-wider uppercase">Pending OD Approvals</p>
                <p className="text-3.5xl font-extrabold text-purple-400 mt-3 tracking-tight">{loading ? "—" : pendingODs.length}</p>
                {!loading && (
                  <p className="text-[10px] text-slate-500 mt-3 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-purple-500" />
                    Awaiting academic approval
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

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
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
              <div className="space-y-3">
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

        {/* Today's Timetable */}
        <Card>
          <CardHeader>
            <CardTitle>Today's Timetable ({todayName})</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="text-center py-8 text-slate-400 animate-pulse">Loading timetable...</div>
            ) : todaySlots.length === 0 ? (
              <div className="text-center py-10">
                <p className="text-slate-400 font-semibold">No Classes Today</p>
                <p className="text-slate-600 text-sm mt-1">You have no lectures scheduled for {todayName}.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {todaySlots
                  .sort((a, b) => (a.slotNumber || 0) - (b.slotNumber || 0))
                  .map((slot) => (
                    <div key={slot._id} className="p-4 bg-slate-800/40 rounded-xl border border-slate-800 hover:border-slate-700 transition-colors">
                      <div className="flex justify-between items-start gap-3">
                        <div className="flex-1">
                          <p className="font-bold text-slate-100 text-sm">
                            {slot.course?.name || slot.course?.title || "Subject Name Not Available"}
                          </p>
                          {slot.course?.code && (
                            <p className="text-xs text-slate-500 mt-0.5">({slot.course.code})</p>
                          )}
                          <p className="text-xs text-slate-500 mt-1">
                            Room: {slot.roomNumber || "Room TBA"}
                          </p>
                        </div>
                        <span className="px-2.5 py-0.5 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 font-semibold text-xs rounded-full shrink-0">
                          Slot {slot.slotNumber} · Sec {slot.section}
                        </span>
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Pending Event Duty & Academic Leave (OD) Requests */}
      <Card>
        <CardHeader className="flex flex-row justify-between items-center">
          <CardTitle>Pending Event Duty & Academic Leave Requests</CardTitle>
          <Button
            onClick={() => navigate("/faculty/od-requests")}
            variant="secondary"
            size="sm"
            className="text-xs"
          >
            Manage Approvals
          </Button>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8 text-slate-400 animate-pulse">Loading leave requests...</div>
          ) : pendingODs.length === 0 ? (
            <div className="text-center py-8 text-slate-500 italic">No pending leave or duty approvals.</div>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-slate-800 bg-slate-950/20">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-900/60 text-slate-400 border-b border-slate-800 text-xs font-semibold uppercase tracking-wider">
                    <th className="px-4 py-3">Student</th>
                    <th className="px-4 py-3">Event / Course</th>
                    <th className="px-4 py-3">Dates</th>
                    <th className="px-4 py-3">Reason</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800 text-slate-300 text-sm">
                  {pendingODs.slice(0, 5).map((req) => (
                    <tr key={req._id} className="hover:bg-slate-900/30 transition-colors">
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-200">
                          {req.studentName || `${req.student?.user?.firstName || ""} ${req.student?.user?.lastName || ""}`}
                        </div>
                        <div className="text-xs text-slate-500">
                          Roll: {req.rollNumber || "N/A"}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        {req.academicEvent?.title || req.course?.name || "General"}
                      </td>
                      <td className="px-4 py-3 text-xs">
                        {new Date(req.startDate).toLocaleDateString()} to {new Date(req.endDate).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3 truncate max-w-xs">{req.reason}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default FacultyDashboard;

import React, { useState, useEffect } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "../../components/Card";
import { parent } from "../../api/endpoints";
import Alert from "../../components/Alert";
import { Clock, BookOpen, GraduationCap, Calendar, FileText, User, AlertTriangle, Bell } from "lucide-react";


const ParentDashboard = () => {
  const [children, setChildren] = useState([]);
  const [selectedChildId, setSelectedChildId] = useState("");
  const [error, setError] = useState(null);
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);

  const getTodayStatus = () => {
    if (!dashboardData || !dashboardData.history || dashboardData.history.length === 0) return "No Class / Unmarked";
    const todayStr = new Date().toDateString();
    const todayRecord = dashboardData.history.find(r => new Date(r.recordedAt || r.createdAt).toDateString() === todayStr);
    return todayRecord ? todayRecord.status : "No Class / Unmarked";
  };

  const lastRecord = dashboardData?.history?.[0] || null;

  useEffect(() => {
    loadChildren();
  }, []);

  const loadChildren = async () => {
    try {
      const res = await parent.getChildren();
      const childrenList = res.data?.data || [];
      setChildren(childrenList);
      if (childrenList.length > 0) {
        setSelectedChildId(childrenList[0]._id);
      } else {
        setLoading(false);
      }
    } catch (err) {
      setError("Failed to load linked student profiles.");
      setLoading(false);
    }
  };

  useEffect(() => {
    if (selectedChildId) {
      loadDashboard(selectedChildId);
    }
  }, [selectedChildId]);

  const loadDashboard = async (childId) => {
    setLoading(true);
    setError(null);
    try {
      const res = await parent.getChildDashboard(childId);
      setDashboardData(res.data?.data || null);
    } catch (err) {
      setError("Failed to load child academic details.");
    } finally {
      setLoading(false);
    }
  };

  if (loading && children.length === 0) {
    return <div className="p-8 text-center text-slate-400">Loading parent account details...</div>;
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-100">Parent Dashboard</h1>
          <p className="text-slate-400 mt-1">Monitor your child's real-time university performance</p>
        </div>

        {children.length > 1 && (
          <div className="flex items-center gap-3 bg-slate-900 border border-slate-800 p-2 rounded-lg">
            <span className="text-sm font-medium text-slate-400">Select Child:</span>
            <select
              value={selectedChildId}
              onChange={(e) => setSelectedChildId(e.target.value)}
              className="bg-slate-950 border border-slate-700 text-slate-100 rounded px-3 py-1.5 focus:outline-none focus:border-cyan-500"
            >
              {children.map((child) => (
                <option key={child._id} value={child._id}>
                  {child.user?.displayName || `${child.user?.firstName} ${child.user?.lastName}`} ({child.rollNumber})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {error && <Alert type="error" title="Access Error">{error}</Alert>}

      {children.length === 0 && !loading && (
        <Alert type="warning" title="No Linked Profiles">
          No student profiles are linked to this parent account yet. Please contact the university administrator.
        </Alert>
      )}

      {dashboardData && (
        <div className="space-y-8">
          {/* Top Info row */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <Card className="border border-slate-800 bg-slate-900/60 backdrop-blur-md">
              <CardContent className="pt-6 flex items-center gap-4">
                <div className="p-3 bg-cyan-500/10 text-cyan-400 rounded-lg">
                  <User className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-xs text-slate-400 font-medium">Student Name</p>
                  <h3 className="text-lg font-bold text-slate-100 mt-1">
                    {dashboardData.student?.user?.displayName || `${dashboardData.student?.user?.firstName} ${dashboardData.student?.user?.lastName}`}
                  </h3>
                </div>
              </CardContent>
            </Card>

            <Card className="border border-slate-800 bg-slate-900/60 backdrop-blur-md">
              <CardContent className="pt-6 flex items-center gap-4">
                <div className="p-3 bg-green-500/10 text-green-400 rounded-lg">
                  <Clock className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-xs text-slate-400 font-medium">Overall Attendance</p>
                  <h3 className={`text-lg font-bold mt-1 ${dashboardData.attendance?.percentage < 75 ? "text-red-400" : "text-slate-100"}`}>
                    {dashboardData.attendance?.percentage}%
                  </h3>
                </div>
              </CardContent>
            </Card>

            <Card className="border border-slate-800 bg-slate-900/60 backdrop-blur-md">
              <CardContent className="pt-6 flex items-center gap-4">
                <div className="p-3 bg-amber-500/10 text-amber-400 rounded-lg">
                  <GraduationCap className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-xs text-slate-400 font-medium">Cumulative CGPA</p>
                  <h3 className="text-lg font-bold text-slate-100 mt-1">
                    {dashboardData.cgpa ? dashboardData.cgpa : <span className="text-slate-500 text-sm font-normal">Not yet available</span>}
                  </h3>
                </div>
              </CardContent>
            </Card>

            <Card className="border border-slate-800 bg-slate-900/60 backdrop-blur-md">
              <CardContent className="pt-6 flex items-center gap-4">
                <div className="p-3 bg-purple-500/10 text-purple-400 rounded-lg">
                  <BookOpen className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-xs text-slate-400 font-medium">Semester / Section</p>
                  <h3 className="text-lg font-bold text-slate-100 mt-1">
                    Sem {dashboardData.student?.currentSemester} | Sec {dashboardData.student?.section || "A"}
                  </h3>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Smart Attendance Telemetry Panel */}
          <div className="bg-slate-900/60 border border-slate-850 p-5 rounded-2xl backdrop-blur-md grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="border-r border-slate-800/60 pr-4 last:border-0">
              <p className="text-[10px] uppercase font-bold tracking-wider text-slate-500">Today's Status</p>
              <p className={`text-base font-bold mt-1.5 ${getTodayStatus() === 'PRESENT' ? 'text-green-400' : getTodayStatus() === 'ABSENT' ? 'text-red-400' : 'text-slate-300'}`}>
                {getTodayStatus()}
              </p>
            </div>

            <div className="border-r border-slate-800/60 pr-4 last:border-0">
              <p className="text-[10px] uppercase font-bold tracking-wider text-slate-500">Last Attendance Session</p>
              {lastRecord ? (
                <div className="mt-1">
                  <p className="text-xs font-semibold text-slate-200 truncate">{lastRecord.attendanceSession?.course?.name || "Attendance Checked"}</p>
                  <p className="text-[10px] text-slate-400 mt-0.5">{new Date(lastRecord.recordedAt || lastRecord.createdAt).toLocaleString()}</p>
                </div>
              ) : (
                <p className="text-xs text-slate-400 mt-1.5">No recent check-ins</p>
              )}
            </div>

            <div className="border-r border-slate-800/60 pr-4 last:border-0">
              <p className="text-[10px] uppercase font-bold tracking-wider text-slate-500">Face Recognition Result</p>
              {lastRecord?.metadata?.verificationResult?.faceMatch ? (
                <div className="mt-1">
                  <span className={`text-xs font-bold px-2 py-0.5 rounded ${lastRecord.metadata.verificationResult.faceMatch.passed ? 'bg-green-500/15 text-green-400' : 'bg-red-500/15 text-red-400'}`}>
                    {lastRecord.metadata.verificationResult.faceMatch.passed ? 'Verified' : 'Failed'}
                  </span>
                  <span className="text-[10px] text-slate-400 block mt-1">
                    Similarity: {(lastRecord.metadata.verificationResult.faceMatch.bestMatch?.score * 100).toFixed(1)}%
                  </span>
                </div>
              ) : (
                <p className="text-xs text-slate-400 mt-1.5">Manual Entry / Faculty Checked</p>
              )}
            </div>

            <div>
              <p className="text-[10px] uppercase font-bold tracking-wider text-slate-500">GPS Verification Status</p>
              {lastRecord?.metadata?.verificationResult?.gps ? (
                <div className="mt-1">
                  <span className={`text-xs font-bold px-2 py-0.5 rounded ${lastRecord.metadata.verificationResult.gps.passed ? 'bg-green-500/15 text-green-400' : 'bg-red-500/15 text-red-400'}`}>
                    {lastRecord.metadata.verificationResult.gps.passed ? 'Verified Geofence' : 'Outside Boundary'}
                  </span>
                  {lastRecord.metadata.verificationResult.gps.distanceMeters !== undefined && (
                    <span className="text-[10px] text-slate-400 block mt-1">
                      Distance: {Math.round(lastRecord.metadata.verificationResult.gps.distanceMeters)}m from center
                    </span>
                  )}
                </div>
              ) : (
                <p className="text-xs text-slate-400 mt-1.5">Manual Entry / Faculty Checked</p>
              )}
            </div>
          </div>

          {/* Attendance Warning */}
          {dashboardData.attendance?.percentage < 75 && (
            <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-4 rounded-lg flex items-center gap-3">
              <AlertTriangle className="w-6 h-6 shrink-0" />
              <div>
                <h4 className="font-bold">Defaulter Warning: Low Attendance Alert</h4>
                <p className="text-sm text-red-300/80 mt-0.5">Your child's attendance is currently below the university threshold (75%). They may not be eligible to write end-semester exams.</p>
              </div>
            </div>
          )}

          {/* Main Grid split */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* History and Calendar */}
            <div className="lg:col-span-2 space-y-8">
              {/* Daily attendance log */}
              <Card className="border border-slate-800 bg-slate-900/60 backdrop-blur-md">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Clock className="w-5 h-5 text-cyan-400" /> Recent Attendance Log
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-800 text-xs text-slate-400 uppercase">
                          <th className="py-3 px-4">Date</th>
                          <th className="py-3 px-4">Status</th>
                          <th className="py-3 px-4">Session Notes</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-850 text-sm text-slate-200">
                        {dashboardData.history?.length === 0 ? (
                          <tr>
                            <td colSpan={3} className="py-6 px-4 text-center text-slate-500">No attendance logs loaded.</td>
                          </tr>
                        ) : (
                          dashboardData.history?.map((rec) => (
                            <tr key={rec._id} className="hover:bg-slate-800/20">
                              <td className="py-3.5 px-4 font-medium">
                                {new Date(rec.recordedAt || rec.createdAt).toLocaleDateString()}
                              </td>
                              <td className="py-3.5 px-4">
                                <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                                  rec.status === "PRESENT" ? "bg-green-500/10 text-green-400" :
                                  rec.status === "ABSENT" ? "bg-red-500/10 text-red-400" :
                                  "bg-amber-500/10 text-amber-400"
                                }`}>
                                  {rec.status}
                                </span>
                              </td>
                              <td className="py-3.5 px-4 text-slate-400">
                                {rec.reason || "Standard Check-in"}
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>

              {/* Document request / OD status */}
              <Card className="border border-slate-800 bg-slate-900/60 backdrop-blur-md">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <FileText className="w-5 h-5 text-cyan-400" /> OD Leave & Documents Requests
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div>
                      <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">On-Duty Approvals</h4>
                      {dashboardData.odRequests?.length === 0 ? (
                        <p className="text-sm text-slate-500">No OD applications submitted.</p>
                      ) : (
                        <div className="divide-y divide-slate-800">
                          {dashboardData.odRequests?.map(od => (
                            <div key={od._id} className="py-2.5 flex justify-between items-center text-sm">
                              <div>
                                <span className="font-semibold text-slate-200">{od.course?.name || "Course Exception"}</span>
                                <span className="text-xs text-slate-400 block mt-0.5">Dates: {new Date(od.startDate).toLocaleDateString()} - {new Date(od.endDate).toLocaleDateString()}</span>
                              </div>
                              <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                                od.status === "APPROVED" ? "bg-green-500/10 text-green-400" :
                                od.status === "REJECTED" ? "bg-red-500/10 text-red-400" :
                                "bg-amber-500/10 text-amber-400"
                              }`}>
                                {od.status}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Sidebar widgets */}
            <div className="space-y-8">
              {/* Academic Calendar alerts */}
              <Card className="border border-slate-800 bg-slate-900/60 backdrop-blur-md">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Calendar className="w-5 h-5 text-cyan-400" /> Academic Timeline
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {dashboardData.events?.slice(0, 5).map(event => (
                      <div key={event._id} className="border-l-2 border-cyan-500 pl-4 py-1">
                        <h4 className="text-sm font-bold text-slate-200">{event.title}</h4>
                        <p className="text-xs text-slate-400 mt-1">{new Date(event.startDate).toLocaleDateString()}</p>
                        <span className="inline-block mt-1 text-[10px] uppercase font-bold bg-slate-800 px-2 py-0.5 rounded text-slate-300">
                          {event.type}
                        </span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Recent Notifications */}
              <Card className="border border-slate-800 bg-slate-900/60 backdrop-blur-md">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Bell className="w-5 h-5 text-cyan-400" /> Child Alerts
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {dashboardData.notifications?.length === 0 ? (
                      <p className="text-sm text-slate-500 text-center py-4">No recent alerts.</p>
                    ) : (
                      dashboardData.notifications?.slice(0, 5).map(notif => (
                        <div key={notif._id} className="bg-slate-950/40 p-3 rounded-lg border border-slate-850">
                          <h4 className="text-xs font-bold text-slate-300">{notif.title}</h4>
                          <p className="text-xs text-slate-400 mt-1">{notif.message}</p>
                        </div>
                      ))
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ParentDashboard;

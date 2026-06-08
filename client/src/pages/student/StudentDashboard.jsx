import React, { useEffect, useState } from "react";
import { BarChart3, Users, BookOpen, Clock } from "lucide-react";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
} from "../../components/Card";
import React, { useEffect, useMemo } from 'react';
import { BarChart3, Users, BookOpen, Clock } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/Card';
import useAuthStore from '../../store/authStore';
import useAsync from '../../hooks/useAsync';
import { enrollment, attendance, session } from '../../api/endpoints';

const StudentDashboard = () => {
  const user = useAuthStore((state) => state.user);

  const enrollHook = useAsync(() => enrollment.listEnrollments({ student: user?.studentProfile, limit: 1000 }), [user?.studentProfile], { immediate: false, retries: 2 });
  const attendanceHook = useAsync(() => attendance.listRecords({ student: user?.studentProfile, limit: 1000 }), [user?.studentProfile], { immediate: false, retries: 2 });
  const sessionsHook = useAsync(() => session.listSessions({ limit: 200 }), [], { immediate: false, retries: 2 });

  useEffect(() => {
    if (user?.studentProfile) {
      enrollHook.execute();
      attendanceHook.execute();
      sessionsHook.execute();
    }
  }, [user?.studentProfile]);

  const loading = enrollHook.loading || attendanceHook.loading || sessionsHook.loading;
  const error = enrollHook.error || attendanceHook.error || sessionsHook.error;

  // Compute derived stats
  const coursesEnrolled = enrollHook.data?.data?.length || 0;
  const totalAttendance = attendanceHook.data?.data?.length || 0;
  const presentCount = (attendanceHook.data?.data || []).filter((r) => r.status === 'PRESENT').length;
  const attendanceRate = totalAttendance > 0 ? Math.round((presentCount / totalAttendance) * 100) : 0;

  const upcomingSessions = useMemo(() => {
    const enrollCourseIds = new Set((enrollHook.data?.data || []).map((e) => e.course?._id).filter(Boolean));
    const now = Date.now();
    return (sessionsHook.data?.data || []).filter((s) => {
      const ts = new Date(s.scheduledAt).getTime();
      return ts > now && enrollCourseIds.has(s.course?._id);
    }).slice(0, 5).length;
  }, [enrollHook.data, sessionsHook.data]);

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-100">Welcome, {user?.firstName}!</h1>
        <p className="text-slate-400 mt-2">Here's your attendance overview for this term</p>
      </div>

      {error && (
        <div className="mb-4 text-sm text-red-400">Error loading dashboard data: {error.message || String(error)}</div>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-400 text-sm font-medium">Attendance Rate</p>
                <p className="text-3xl font-bold text-cyan-400 mt-2">{loading ? '—' : `${attendanceRate}%`}</p>
              </div>
              <div className="w-12 h-12 bg-cyan-600/20 rounded-lg flex items-center justify-center">
                <BarChart3 className="w-6 h-6 text-cyan-400" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-400 text-sm font-medium">Courses</p>
                <p className="text-3xl font-bold text-green-400 mt-2">{loading ? '—' : coursesEnrolled}</p>
              </div>
              <div className="w-12 h-12 bg-green-600/20 rounded-lg flex items-center justify-center">
                <BookOpen className="w-6 h-6 text-green-400" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-400 text-sm font-medium">Next Sessions</p>
                <p className="text-3xl font-bold text-blue-400 mt-2">{loading ? '—' : upcomingSessions}</p>
              </div>
              <div className="w-12 h-12 bg-blue-600/20 rounded-lg flex items-center justify-center">
                <Clock className="w-6 h-6 text-blue-400" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-400 text-sm font-medium">Total Marked</p>
                <p className="text-3xl font-bold text-purple-400 mt-2">{loading ? '—' : totalAttendance}</p>
              </div>
              <div className="w-12 h-12 bg-purple-600/20 rounded-lg flex items-center justify-center">
                <Users className="w-6 h-6 text-purple-400" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Activity */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Attendance</CardTitle>
        </CardHeader>
        <CardContent>
          {attendanceHook.loading ? (
            <div className="text-center py-8">
              <div className="w-8 h-8 border-4 border-slate-700 border-t-cyan-500 rounded-full animate-spin mx-auto mb-3" />
              <p className="text-slate-400">Loading records...</p>
            </div>
          ) : (attendanceHook.data?.data || []).slice(0, 6).map((record) => (
            <div key={record._id} className="flex items-center justify-between p-4 bg-slate-800/50 rounded-lg mb-3">
              <div>
                <p className="font-medium text-slate-100">{record.enrollment?.course?.name || 'Course'}</p>
                <p className="text-sm text-slate-400 mt-1">{new Date(record.recordedAt).toLocaleString()}</p>
              </div>
              <span className={`px-3 py-1 ${record.status === 'PRESENT' ? 'bg-green-600/20 text-green-400' : 'bg-red-600/20 text-red-400'} text-sm font-medium rounded-full`}>
                {record.status}
              </span>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
};

export default StudentDashboard;
                  </p>
                </div>
                <span className="px-3 py-1 bg-green-600/20 text-green-400 text-sm font-medium rounded-full">
                  Present
                </span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default StudentDashboard;

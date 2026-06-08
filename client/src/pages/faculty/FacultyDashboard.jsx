import React, { useEffect, useState } from "react";
import { BarChart3, Clock, Users, Zap } from "lucide-react";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
} from "../../components/Card";
import Button from "../../components/Button";
import { session } from "../../api/endpoints";
import useAuthStore from "../../store/authStore";

const FacultyDashboard = () => {
  const user = useAuthStore((state) => state.user);
  import React, { useEffect } from 'react';
  import { BarChart3, Clock, Users, Zap } from 'lucide-react';
  import { Card, CardHeader, CardTitle, CardContent } from '../../components/Card';
  import Button from '../../components/Button';
  import { session, attendance } from '../../api/endpoints';
  import useAuthStore from '../../store/authStore';
  import useAsync from '../../hooks/useAsync';

  const FacultyDashboard = () => {
    const user = useAuthStore((state) => state.user);

    const sessionsHook = useAsync(() => session.listSessions({ limit: 200, facultyId: user?.facultyProfile }), [user?.facultyProfile], { immediate: false, retries: 2 });
    const attendanceHook = useAsync(() => attendance.listRecords({ facultyId: user?.facultyProfile, limit: 2000 }), [user?.facultyProfile], { immediate: false, retries: 2 });

    useEffect(() => {
      if (user?.facultyProfile) {
        sessionsHook.execute();
        attendanceHook.execute();
      }
    }, [user?.facultyProfile]);

    const loading = sessionsHook.loading || attendanceHook.loading;
    const error = sessionsHook.error || attendanceHook.error;

    const sessions = sessionsHook.data?.data || [];
    const attendanceRecords = attendanceHook.data?.data || [];

    const activeSessions = sessions.filter((s) => s.status === 'OPEN').length;
    const todaySessions = sessions.filter((s) => {
      const d = new Date(s.scheduledAt);
      const now = new Date();
      return d.toDateString() === now.toDateString();
    }).length;

    const uniqueStudents = new Set((attendanceRecords || []).map((r) => r.student));
    const totalStudents = uniqueStudents.size;
    const pendingVerifications = (attendanceRecords || []).filter((r) => r.status === 'PENDING').length;

    return (
      <div>
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-100">Welcome, Prof. {user?.lastName}</h1>
          <p className="text-slate-400 mt-2">Manage your sessions and student attendance</p>
        </div>

        {error && <div className="mb-4 text-sm text-red-400">Error loading data: {error.message || String(error)}</div>}

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-slate-400 text-sm font-medium">Active Sessions</p>
                  <p className="text-3xl font-bold text-cyan-400 mt-2">{loading ? '—' : activeSessions}</p>
                </div>
                <div className="w-12 h-12 bg-cyan-600/20 rounded-lg flex items-center justify-center">
                  <Zap className="w-6 h-6 text-cyan-400" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-slate-400 text-sm font-medium">Today's Sessions</p>
                  <p className="text-3xl font-bold text-green-400 mt-2">{loading ? '—' : todaySessions}</p>
                </div>
                <div className="w-12 h-12 bg-green-600/20 rounded-lg flex items-center justify-center">
                  <Clock className="w-6 h-6 text-green-400" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-slate-400 text-sm font-medium">Students</p>
                  <p className="text-3xl font-bold text-blue-400 mt-2">{loading ? '—' : totalStudents}</p>
                </div>
                <div className="w-12 h-12 bg-blue-600/20 rounded-lg flex items-center justify-center">
                  <Users className="w-6 h-6 text-blue-400" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-slate-400 text-sm font-medium">Pending</p>
                  <p className="text-3xl font-bold text-purple-400 mt-2">{loading ? '—' : pendingVerifications}</p>
                </div>
                <div className="w-12 h-12 bg-purple-600/20 rounded-lg flex items-center justify-center">
                  <BarChart3 className="w-6 h-6 text-purple-400" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Recent Sessions */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Recent Sessions</CardTitle>
              <Button variant="secondary" size="sm" onClick={() => { sessionsHook.execute(); attendanceHook.execute(); }}>
                Refresh
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {sessionsHook.loading ? (
              <div className="text-center py-8 text-slate-400">Loading sessions...</div>
            ) : sessions.length === 0 ? (
              <div className="text-center py-8 text-slate-400">No sessions found</div>
            ) : (
              <div className="space-y-3">
                {sessions.map((s) => (
                  <div key={s._id} className="flex items-center justify-between p-4 bg-slate-800/50 rounded-lg">
                    <div>
                      <p className="font-medium text-slate-100">{s.course?.name}</p>
                      <p className="text-sm text-slate-400 mt-1">Section {s.section} • {new Date(s.scheduledAt).toLocaleDateString()}</p>
                    </div>
                    <span className={`px-3 py-1 rounded-full text-sm font-medium ${s.status === 'OPEN' ? 'bg-green-600/20 text-green-400' : 'bg-slate-700/50 text-slate-400'}`}>{s.status}</span>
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
        <CardContent>
          {loading ? (
            <div className="text-center py-8 text-slate-400">
              Loading sessions...
            </div>
          ) : sessions.length === 0 ? (
            <div className="text-center py-8 text-slate-400">
              No sessions found
            </div>
          ) : (
            <div className="space-y-3">
              {sessions.map((s) => (
                <div
                  key={s._id}
                  className="flex items-center justify-between p-4 bg-slate-800/50 rounded-lg"
                >
                  <div>
                    <p className="font-medium text-slate-100">
                      {s.course?.name}
                    </p>
                    <p className="text-sm text-slate-400 mt-1">
                      Section {s.section} •{" "}
                      {new Date(s.scheduledAt).toLocaleDateString()}
                    </p>
                  </div>
                  <span
                    className={`px-3 py-1 rounded-full text-sm font-medium ${
                      s.status === "OPEN"
                        ? "bg-green-600/20 text-green-400"
                        : "bg-slate-700/50 text-slate-400"
                    }`}
                  >
                    {s.status}
                  </span>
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

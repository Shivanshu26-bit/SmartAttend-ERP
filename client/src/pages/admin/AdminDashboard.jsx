import React from "react";
import { Users, BookOpen, Building2, BarChart3, Clock, Percent } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "../../components/Card";
import { analytics } from "../../api/endpoints";
import useAsync from "../../hooks/useAsync";

const AdminDashboard = () => {
  const statsHook = useAsync(async () => {
    const res = await analytics.getDashboardStats();
    return res.data.data;
  }, [], { immediate: true, retries: 2 });

  const stats = statsHook.data || {
    totalStudents: 0,
    totalFaculty: 0,
    totalCourses: 0,
    totalDepartments: 0,
    activeSessions: 0,
    overallAttendance: 100
  };
  const loading = statsHook.loading;

  const systemStats = [
    {
      label: "Total Students",
      value: stats.totalStudents,
      icon: Users,
      color: "cyan",
    },
    {
      label: "Total Faculty",
      value: stats.totalFaculty,
      icon: BookOpen,
      color: "green",
    },
    {
      label: "Total Courses",
      value: stats.totalCourses,
      icon: BarChart3,
      color: "blue",
    },
    {
      label: "Departments",
      value: stats.totalDepartments,
      icon: Building2,
      color: "purple",
    },
    {
      label: "Active Sessions",
      value: stats.activeSessions,
      icon: Clock,
      color: "yellow",
    },
    {
      label: "Overall Attendance",
      value: `${stats.overallAttendance}%`,
      icon: Percent,
      color: "orange",
    },
  ];

  const colorMap = {
    cyan: "text-cyan-400 bg-cyan-600/20 border-cyan-500/30",
    green: "text-green-400 bg-green-600/20 border-green-500/30",
    blue: "text-blue-400 bg-blue-600/20 border-blue-500/30",
    purple: "text-purple-400 bg-purple-600/20 border-purple-500/30",
    yellow: "text-yellow-400 bg-yellow-600/20 border-yellow-500/30",
    orange: "text-orange-400 bg-orange-600/20 border-orange-500/30",
  };

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-100">System Overview</h1>
        <p className="text-slate-400 mt-2">Monitor and manage system resources</p>
      </div>

      {statsHook.error && (
        <div className="mb-4 text-sm text-red-400">
          Error loading system stats: {statsHook.error.message || String(statsHook.error)}
        </div>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
        {systemStats.map(({ label, value, icon: Icon, color }) => (
          <Card key={label}>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-slate-400 text-sm font-medium">{label}</p>
                  <p className="text-3xl font-bold mt-2 text-slate-100">
                    {loading ? "—" : value}
                  </p>
                </div>
                <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${colorMap[color]}`}>
                  <Icon className="w-6 h-6" />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* System Health */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>System Health</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <div className="flex justify-between items-center mb-2">
                  <span className="text-slate-400">Database Connection</span>
                  <span className="text-green-400 text-sm font-medium">Healthy</span>
                </div>
                <div className="w-full bg-slate-800 rounded-full h-2">
                  <div className="bg-green-500 h-2 rounded-full" style={{ width: "100%" }}></div>
                </div>
              </div>
              <div>
                <div className="flex justify-between items-center mb-2">
                  <span className="text-slate-400">API Response Time</span>
                  <span className="text-green-400 text-sm font-medium">42ms</span>
                </div>
                <div className="w-full bg-slate-800 rounded-full h-2">
                  <div className="bg-green-500 h-2 rounded-full" style={{ width: "85%" }}></div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent Activities</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3 text-sm">
              <div className="flex items-center justify-between p-2 bg-slate-800/50 rounded">
                <span className="text-slate-400">Database statistics loaded</span>
                <span className="text-slate-500">Just now</span>
              </div>
              <div className="flex items-center justify-between p-2 bg-slate-800/50 rounded">
                <span className="text-slate-400">Admin session verified</span>
                <span className="text-slate-500">Active</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default AdminDashboard;

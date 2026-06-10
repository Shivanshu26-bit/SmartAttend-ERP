import React from "react";
import { Link, useLocation } from "react-router-dom";
import { X, BarChart3, Users, BookOpen, Clock, LogOut, Building2, GraduationCap, UserCog, Calendar, ShieldAlert, User, Bell, Settings, FileText } from "lucide-react";
import useAuthStore from "../store/authStore";

const Sidebar = ({ open, onClose }) => {
  const location = useLocation();
  const { user, logout } = useAuthStore();

  const isActive = (path) => location.pathname === path;

  const studentLinks = [
    { path: "/student/dashboard", icon: BarChart3, label: "Dashboard" },
    { path: "/student/attendance", icon: Clock, label: "Attendance" },
    { path: "/student/courses", icon: BookOpen, label: "Courses" },
    { path: "/student/timetable", icon: Calendar, label: "Timetable" },
    { path: "/student/documents", icon: FileText, label: "Document Vault" },
    { path: "/student/calendar", icon: Calendar, label: "Academic Calendar" },
    { path: "/student/results", icon: GraduationCap, label: "My Results" },
    { path: "/student/od-requests", icon: Calendar, label: "OD Requests" },
    { path: "/student/placement-drives", icon: BookOpen, label: "Placement Portal" },
    { path: "/student/fee-portal", icon: FileText, label: "Fee Management" },
    { path: "/student/notifications", icon: Bell, label: "Notifications" },
    { path: "/student/profile", icon: User, label: "My Profile" },
  ];

  const facultyLinks = [
    { path: "/faculty/dashboard", icon: BarChart3, label: "Dashboard" },
    { path: "/faculty/sessions", icon: Clock, label: "Sessions" },
    { path: "/faculty/courses", icon: BookOpen, label: "Courses" },
    { path: "/faculty/timetable", icon: Calendar, label: "Timetable" },
    { path: "/faculty/calendar", icon: Calendar, label: "Academic Calendar" },
    { path: "/faculty/marks", icon: BookOpen, label: "Internal Marks" },
    { path: "/faculty/students", icon: Users, label: "Students" },
    { path: "/faculty/od-requests", icon: Calendar, label: "OD Approvals" },
    { path: "/faculty/notifications", icon: Bell, label: "Notifications" },
    { path: "/faculty/profile", icon: User, label: "Profile & Settings" },
  ];

  const adminLinks = [
    { path: "/admin/dashboard", icon: BarChart3, label: "Dashboard" },
    { path: "/admin/analytics", icon: BarChart3, label: "Analytics" },
    { path: "/admin/reports", icon: Clock, label: "Reports" },
    { path: "/admin/users", icon: UserCog, label: "Users" },
    { path: "/admin/departments", icon: Building2, label: "Departments" },
    { path: "/admin/courses", icon: BookOpen, label: "Courses" },
    { path: "/admin/allocations", icon: BookOpen, label: "Course Allocations" },
    { path: "/admin/faculties", icon: Users, label: "Faculty Profiles" },
    { path: "/admin/students", icon: GraduationCap, label: "Student Profiles" },
    { path: "/admin/timetable", icon: Clock, label: "Timetables" },
    { path: "/admin/documents", icon: FileText, label: "Document Requests" },
    { path: "/admin/calendar", icon: Calendar, label: "Academic Calendar" },
    { path: "/admin/od-management", icon: Calendar, label: "OD Management" },
    { path: "/admin/audit-logs", icon: ShieldAlert, label: "Audit Logs" },
    { path: "/admin/notifications", icon: Bell, label: "Notifications" },
    { path: "/admin/settings", icon: Settings, label: "System Settings" },
  ];

  const parentLinks = [
    { path: "/parent/dashboard", icon: BarChart3, label: "Dashboard" },
  ];

  const placementOfficerLinks = [
    { path: "/placement/drives", icon: BookOpen, label: "Job Drives" },
    { path: "/placement/console", icon: UserCog, label: "Placement Console" },
  ];

  let links = [];
  if (user?.role === "STUDENT") links = studentLinks;
  else if (user?.role === "FACULTY") links = facultyLinks;
  else if (user?.role === "ADMIN") links = adminLinks;
  else if (user?.role === "PARENT") links = parentLinks;
  else if (user?.role === "PLACEMENT_OFFICER") links = placementOfficerLinks;

  return (
    <>
      {/* Overlay */}
      {open && (
        <div
          className="fixed inset-0 bg-black/50 lg:hidden z-30"
          onClick={onClose}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:relative inset-y-0 left-0 w-64 bg-slate-900 border-r border-slate-800 transform transition-transform duration-300 ease-in-out lg:transform-none z-40 ${
          open ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="h-full flex flex-col">
          <div className="p-6 flex items-center justify-between">
            <h2 className="text-lg font-bold text-cyan-400">Menu</h2>
            <button
              onClick={onClose}
              className="text-slate-400 hover:text-slate-300 lg:hidden"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav className="flex-1 px-4 space-y-2 overflow-y-auto">
            {links.map(({ path, icon: Icon, label }) => (
              <Link
                key={path}
                to={path}
                onClick={onClose}
                className={`flex items-center gap-3 px-4 py-2.5 rounded-lg transition-all duration-200 ${
                  isActive(path)
                    ? "bg-cyan-600/20 border border-cyan-600 text-cyan-400"
                    : "text-slate-300 hover:bg-slate-800/50 hover:text-slate-100"
                }`}
              >
                <Icon className="w-5 h-5" />
                {label}
              </Link>
            ))}
          </nav>

          <div className="p-4 border-t border-slate-800 space-y-2">
            <button
              onClick={() => {
                logout();
                onClose();
              }}
              className="w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-slate-300 hover:bg-red-600/20 hover:text-red-400 transition-all duration-200"
            >
              <LogOut className="w-5 h-5" />
              Logout
            </button>
          </div>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;

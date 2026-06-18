import React from "react";
import { Link, useLocation } from "react-router-dom";
import { X, BarChart3, Users, BookOpen, Clock, LogOut, Building2, GraduationCap, UserCog, Calendar, ShieldAlert, User, Bell, Settings, FileText, Camera } from "lucide-react";
import useAuthStore from "../store/authStore";

const NAV_SECTIONS = {
  student: [
    {
      heading: "Attendance Core",
      links: [
        { path: "/student/dashboard", icon: BarChart3, label: "Dashboard" },
        { path: "/student/enroll-face", icon: Camera, label: "Face Enrollment" },
        { path: "/student/mark", icon: Clock, label: "Mark Attendance" },
        { path: "/student/attendance", icon: Clock, label: "Attendance History" },
      ],
    },
  ],
  faculty: [
    {
      heading: "Attendance Core",
      links: [
        { path: "/faculty/dashboard", icon: BarChart3, label: "Dashboard" },
        { path: "/faculty/sessions", icon: Clock, label: "Attendance Sessions" },
        { path: "/faculty/attendance-monitor", icon: Clock, label: "Attendance Monitor" },
        { path: "/faculty/reports", icon: FileText, label: "Attendance Reports" },
      ],
    },
  ],
  admin: [
    {
      heading: "Attendance Admin",
      links: [
        { path: "/admin/dashboard", icon: BarChart3, label: "Dashboard" },
        { path: "/admin/users", icon: UserCog, label: "Manage Users" },
        { path: "/admin/students", icon: GraduationCap, label: "Student Profiles" },
        { path: "/admin/faculties", icon: Users, label: "Faculty Profiles" },
        { path: "/admin/reports", icon: FileText, label: "Attendance Reports" },
      ],
    },
  ],
};

const Sidebar = ({ open, onClose }) => {
  const location = useLocation();
  const { user, logout } = useAuthStore();

  const isActive = (path) => location.pathname === path;

  let sections = [];
  if (user?.role === "STUDENT") sections = NAV_SECTIONS.student;
  else if (user?.role === "FACULTY") sections = NAV_SECTIONS.faculty;
  else if (user?.role === "ADMIN") sections = NAV_SECTIONS.admin;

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
        className={`fixed lg:relative lg:h-full inset-y-0 left-0 w-64 bg-[#111827] border-r border-[#334155] transform transition-transform duration-300 ease-in-out lg:transform-none z-40 ${
          open ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="h-full flex flex-col">
          <div className="px-5 py-5 flex items-center justify-between border-b border-[#334155]">
            <div>
              <span className="text-xs uppercase font-bold tracking-widest text-[#3B82F6]">Smart Attendance</span>
              <p className="text-[10px] text-slate-500 mt-0.5 uppercase tracking-wider">
                {user?.role === "STUDENT" ? "Student Portal" :
                 user?.role === "FACULTY" ? "Faculty Portal" :
                 user?.role === "ADMIN" ? "Admin Console" : "Portal"}
              </p>
            </div>
            <button
              onClick={onClose}
              className="text-slate-400 hover:text-slate-300 lg:hidden"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav className="flex-1 overflow-y-auto py-4">
            {sections.map((section) => (
              <div key={section.heading} className="mb-4">
                <p className="px-5 mb-1.5 text-[9px] font-extrabold uppercase tracking-[0.15em] text-slate-600">
                  {section.heading}
                </p>
                <div className="space-y-0.5 px-3">
                  {section.links.map(({ path, icon: Icon, label }) => (
                    <Link
                      key={path}
                      to={path}
                      onClick={onClose}
                      className={`flex items-center gap-3 px-3 py-2 rounded-lg text-[11px] font-semibold tracking-wide transition-all duration-150 ${
                        isActive(path)
                          ? "bg-[#3B82F6]/10 border border-[#3B82F6]/30 text-[#3B82F6]"
                          : "text-[#94A3B8] hover:bg-slate-800/50 hover:text-[#F8FAFC]"
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      {label}
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </nav>

          <div className="p-4 border-t border-[#334155]">
            {user && (
              <div className="mb-3 px-3 py-2 bg-slate-800/40 rounded-lg">
                <p className="text-[11px] font-semibold text-slate-200 truncate">
                  {user.displayName || `${user.firstName || ""} ${user.lastName || ""}`.trim()}
                </p>
                <p className="text-[10px] text-slate-500 mt-0.5">{user.email}</p>
              </div>
            )}
            <button
              onClick={() => {
                logout();
                onClose();
              }}
              className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-[11px] font-semibold text-slate-400 hover:bg-rose-500/10 hover:text-rose-400 border border-transparent hover:border-rose-500/20 transition-all duration-150"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;

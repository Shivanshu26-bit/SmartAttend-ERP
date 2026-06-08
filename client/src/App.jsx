import React, { useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import useAuthStore from "./store/authStore";
import ProtectedRoute from "./components/ProtectedRoute";

// Layouts
import AuthLayout from "./layouts/AuthLayout";
import MainLayout from "./layouts/MainLayout";

// Auth Pages
import LoginPage from "./pages/auth/LoginPage";

// Student Pages
import StudentDashboard from "./pages/student/StudentDashboard";
import AttendancePage from "./pages/student/AttendancePage";
import CoursesPage from "./pages/student/CoursesPage";
import MarkAttendance from "./pages/student/MarkAttendance";
import MyODRequests from "./pages/student/MyODRequests";
import SubmitODRequest from "./pages/student/SubmitODRequest";
import StudentProfile from "./pages/student/StudentProfile";
import StudentNotifications from "./pages/student/StudentNotifications";

// Faculty Pages
import FacultyDashboard from "./pages/faculty/FacultyDashboard";
import SessionsPage from "./pages/faculty/SessionsPage";
import AttendanceMonitor from "./pages/faculty/AttendanceMonitor";
import ODApprovals from "./pages/faculty/ODApprovals";
import FacultyProfile from "./pages/faculty/FacultyProfile";

// Admin Pages
import AdminDashboard from "./pages/admin/AdminDashboard";
import UsersPage from "./pages/admin/UsersPage";
import DepartmentsPage from "./pages/admin/DepartmentsPage";
import AdminCoursesPage from "./pages/admin/CoursesPage";
import AdminFacultiesPage from "./pages/admin/FacultiesPage";
import AdminStudentsPage from "./pages/admin/StudentsPage";
import AttendanceAnalytics from "./pages/admin/AttendanceAnalytics";
import AttendanceReports from "./pages/admin/AttendanceReports";
import ODManagement from "./pages/admin/ODManagement";
import AuditLogs from "./pages/admin/AuditLogs";
import NotificationCenter from "./pages/admin/NotificationCenter";
import SystemSettings from "./pages/admin/SystemSettings";

const App = () => {
  const { isAuthenticated, getCurrentUser } = useAuthStore();

  // Load user on app mount if authenticated
  useEffect(() => {
    if (isAuthenticated) {
      getCurrentUser();
    }
  }, []);

  return (
    <BrowserRouter>
      <Routes>
        {/* Auth Routes */}
        <Route element={<AuthLayout />}>
          <Route path="/login" element={<LoginPage />} />
        </Route>

        {/* Student Routes */}
        <Route
          element={
            <ProtectedRoute requiredRole="STUDENT">
              <MainLayout />
            </ProtectedRoute>
          }
        >
          <Route path="/student/dashboard" element={<StudentDashboard />} />
          <Route path="/student/attendance" element={<AttendancePage />} />
          <Route path="/student/mark" element={<MarkAttendance />} />
          <Route path="/student/courses" element={<CoursesPage />} />
          <Route path="/student/od-requests" element={<MyODRequests />} />
          <Route path="/student/od-requests/new" element={<SubmitODRequest />} />
          <Route path="/student/profile" element={<StudentProfile />} />
          <Route path="/student/notifications" element={<StudentNotifications />} />
        </Route>

        {/* Faculty Routes */}
        <Route
          element={
            <ProtectedRoute requiredRole="FACULTY">
              <MainLayout />
            </ProtectedRoute>
          }
        >
          <Route path="/faculty/dashboard" element={<FacultyDashboard />} />
          <Route path="/faculty/sessions" element={<SessionsPage />} />
          <Route path="/faculty/courses" element={<CoursesPage />} />
          <Route path="/faculty/od-requests" element={<ODApprovals />} />
          <Route path="/faculty/profile" element={<FacultyProfile />} />
          <Route path="/faculty/notifications" element={<NotificationCenter />} />
          <Route
            path="/faculty/attendance-monitor"
            element={<AttendanceMonitor />}
          />
        </Route>

        {/* Admin Routes */}
        <Route
          element={
            <ProtectedRoute requiredRole="ADMIN">
              <MainLayout />
            </ProtectedRoute>
          }
        >
          <Route path="/admin/dashboard" element={<AdminDashboard />} />
          <Route path="/admin/analytics" element={<AttendanceAnalytics />} />
          <Route path="/admin/reports" element={<AttendanceReports />} />
          <Route path="/admin/users" element={<UsersPage />} />
          <Route path="/admin/departments" element={<DepartmentsPage />} />
          <Route path="/admin/courses" element={<AdminCoursesPage />} />
          <Route path="/admin/faculties" element={<AdminFacultiesPage />} />
          <Route path="/admin/students" element={<AdminStudentsPage />} />
          <Route path="/admin/od-management" element={<ODManagement />} />
          <Route path="/admin/audit-logs" element={<AuditLogs />} />
          <Route path="/admin/notifications" element={<NotificationCenter />} />
          <Route path="/admin/settings" element={<SystemSettings />} />
        </Route>

        {/* Default redirects */}
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route
          path="/dashboard"
          element={<Navigate to="/student/dashboard" replace />}
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
};

export default App;

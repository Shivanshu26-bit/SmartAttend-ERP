import React, { useEffect, useRef } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import useAuthStore from "./store/authStore";
import ProtectedRoute from "./components/ProtectedRoute";

// Layouts
import AuthLayout from "./layouts/AuthLayout";
import MainLayout from "./layouts/MainLayout";

// Auth Pages
import LoginPage from "./pages/auth/LoginPage";
import RegisterPage from "./pages/auth/RegisterPage";
import ForgotPasswordPage from "./pages/auth/ForgotPasswordPage";
import ResetPasswordPage from "./pages/auth/ResetPasswordPage";
import VerifyEmailPage from "./pages/auth/VerifyEmailPage";

// Student Pages
import StudentDashboard from "./pages/student/StudentDashboard";
import AttendancePage from "./pages/student/AttendancePage";
import CoursesPage from "./pages/student/CoursesPage";
import MarkAttendance from "./pages/student/MarkAttendance";
import MyODRequests from "./pages/student/MyODRequests";
import SubmitODRequest from "./pages/student/SubmitODRequest";
import StudentProfile from "./pages/student/StudentProfile";
import StudentNotifications from "./pages/student/StudentNotifications";
import ResultsPage from "./pages/student/ResultsPage";
import StudentTimetablePage from "./pages/student/TimetablePage";
import StudentDocumentRequests from "./pages/student/DocumentRequests";
import EnrollFace from "./pages/student/EnrollFace";

// Faculty Pages
import FacultyDashboard from "./pages/faculty/FacultyDashboard";
import SessionsPage from "./pages/faculty/SessionsPage";
import AttendanceMonitor from "./pages/faculty/AttendanceMonitor";
import ODApprovals from "./pages/faculty/ODApprovals";
import FacultyProfile from "./pages/faculty/FacultyProfile";
import MarksEntryPage from "./pages/faculty/MarksEntryPage";
import FacultyTimetablePage from "./pages/faculty/TimetablePage";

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
import AdminTimetablePage from "./pages/admin/TimetablePage";
import CourseAllocationsPage from "./pages/admin/CourseAllocationsPage";
import AdminDocumentApprovals from "./pages/admin/DocumentApprovals";
import CalendarPage from "./pages/shared/CalendarPage";
import ProxyDetection from "./pages/admin/ProxyDetection";

// New Phase 5 Pages
import ParentDashboard from "./pages/parent/ParentDashboard";
import PlacementDrives from "./pages/placement/PlacementDrives";
import PlacementOfficerConsole from "./pages/placement/PlacementOfficerConsole";
import FeePortal from "./pages/fee/FeePortal";

const DashboardRedirect = () => {
  const { user, isAuthenticated } = useAuthStore();
  const getCurrentUser = useAuthStore((state) => state.getCurrentUser);
  const fetchedRef = useRef(false);
  const [isLoading, setIsLoading] = React.useState(isAuthenticated && !user);

  useEffect(() => {
    if (isAuthenticated && !user && !fetchedRef.current) {
      fetchedRef.current = true;
      getCurrentUser().finally(() => setIsLoading(false));
    } else if (!isAuthenticated || user) {
      setIsLoading(false);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated]);

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-slate-700 border-t-primary-500 rounded-full animate-spin mx-auto mb-4" />
          <p className="text-slate-400">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    // Auth failed to resolve — send back to login
    return <Navigate to="/login" replace />;
  }

  if (user.role === "ADMIN") {
    return <Navigate to="/admin/dashboard" replace />;
  }

  if (user.role === "FACULTY") {
    return <Navigate to="/faculty/dashboard" replace />;
  }

  if (user.role === "STUDENT") {
    return <Navigate to="/student/dashboard" replace />;
  }

  return <Navigate to="/unauthorized" replace />;
};

const UnauthorizedPage = () => {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-950 text-white">
      <div className="text-center">
        <h1 className="text-4xl font-bold text-red-500 mb-4">Unauthorized Access</h1>
        <p className="text-slate-400 mb-6">You do not have permission to view this page.</p>
        <button
          onClick={() => window.location.href = "/dashboard"}
          className="px-4 py-2 bg-primary-500 hover:bg-primary-600 rounded text-white font-medium"
        >
          Go to Dashboard
        </button>
      </div>
    </div>
  );
};

const App = () => {

  return (
    <BrowserRouter>
      <Routes>
        {/* Auth Routes */}
        <Route element={<AuthLayout />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/password-reset/confirm" element={<ResetPasswordPage />} />
          <Route path="/verify-email" element={<VerifyEmailPage />} />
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
          <Route path="/student/enroll-face" element={<EnrollFace />} />
          <Route path="/student/attendance" element={<AttendancePage />} />
          <Route path="/student/mark" element={<MarkAttendance />} />
          <Route path="/student/courses" element={<CoursesPage />} />
          <Route path="/student/timetable" element={<StudentTimetablePage />} />
          <Route path="/student/documents" element={<StudentDocumentRequests />} />
          <Route path="/student/calendar" element={<CalendarPage />} />
          <Route path="/student/od-requests" element={<MyODRequests />} />
          <Route path="/student/od-requests/new" element={<SubmitODRequest />} />
          <Route path="/student/profile" element={<StudentProfile />} />
          <Route path="/student/results" element={<ResultsPage />} />
          <Route path="/student/notifications" element={<StudentNotifications />} />
          <Route path="/student/placement-drives" element={<PlacementDrives />} />
          <Route path="/student/fee-portal" element={<FeePortal />} />
        </Route>

        {/* Parent Routes */}
        <Route
          element={
            <ProtectedRoute requiredRole="PARENT">
              <MainLayout />
            </ProtectedRoute>
          }
        >
          <Route path="/parent/dashboard" element={<ParentDashboard />} />
        </Route>

        {/* Placement Officer Routes */}
        <Route
          element={
            <ProtectedRoute requiredRole="PLACEMENT_OFFICER">
              <MainLayout />
            </ProtectedRoute>
          }
        >
          <Route path="/placement/drives" element={<PlacementDrives />} />
          <Route path="/placement/console" element={<PlacementOfficerConsole />} />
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
          <Route path="/faculty/timetable" element={<FacultyTimetablePage />} />
          <Route path="/faculty/calendar" element={<CalendarPage />} />
          <Route path="/faculty/od-requests" element={<ODApprovals />} />
          <Route path="/faculty/marks" element={<MarksEntryPage />} />
          <Route path="/faculty/profile" element={<FacultyProfile />} />
          <Route path="/faculty/notifications" element={<StudentNotifications />} />
          <Route
            path="/faculty/attendance-monitor"
            element={<AttendanceMonitor />}
          />
          <Route path="/faculty/reports" element={<AttendanceReports />} />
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
          <Route path="/admin/proxy-detection" element={<ProxyDetection />} />
          <Route path="/admin/reports" element={<AttendanceReports />} />
          <Route path="/admin/users" element={<UsersPage />} />
          <Route path="/admin/departments" element={<DepartmentsPage />} />
          <Route path="/admin/courses" element={<AdminCoursesPage />} />
          <Route path="/admin/faculties" element={<AdminFacultiesPage />} />
          <Route path="/admin/students" element={<AdminStudentsPage />} />
          <Route path="/admin/od-management" element={<ODManagement />} />
          <Route path="/admin/documents" element={<AdminDocumentApprovals />} />
          <Route path="/admin/calendar" element={<CalendarPage />} />
          <Route path="/admin/audit-logs" element={<AuditLogs />} />
          <Route path="/admin/timetable" element={<AdminTimetablePage />} />
          <Route path="/admin/allocations" element={<CourseAllocationsPage />} />
          <Route path="/admin/notifications" element={<NotificationCenter />} />
          <Route path="/admin/settings" element={<SystemSettings />} />
        </Route>

        {/* Default redirects */}
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route
          path="/dashboard"
          element={<DashboardRedirect />}
        />
        <Route path="/unauthorized" element={<UnauthorizedPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
};

export default App;

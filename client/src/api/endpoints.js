import apiClient from "./client";

// Auth endpoints
export const auth = {
  login: (credentials) => apiClient.post("/auth/login", credentials),
  register: (data) => apiClient.post("/auth/register", data),
  loginWithGoogle: (idToken) => apiClient.post("/auth/google", { idToken }),
  logout: (data) => apiClient.post("/auth/logout", data),
  refreshToken: (refreshToken) =>
    apiClient.post("/auth/refresh-token", { refreshToken }),
  getCurrentUser: () => apiClient.get("/auth/me"),
  requestPasswordReset: (email) =>
    apiClient.post("/auth/password-reset/request", { email }),
  confirmPasswordReset: (token, password) =>
    apiClient.post("/auth/password-reset/confirm", { token, password }),
  requestEmailVerification: (email) =>
    apiClient.post("/auth/verify-email/request", { email }),
  confirmEmailVerification: (token) =>
    apiClient.post("/auth/verify-email/confirm", { token }),
};

// Student endpoints
export const student = {
  listStudents: (query) => apiClient.get("/students", { params: query }),
  getStudent: (id) => apiClient.get(`/students/${id}`),
  createStudent: (data) => apiClient.post("/students", data),
  updateStudent: (id, data) => apiClient.put(`/students/${id}`, data),
  deleteStudent: (id) => apiClient.delete(`/students/${id}`),
};

// Faculty endpoints
export const faculty = {
  listFaculty: (query) => apiClient.get("/faculties", { params: query }),
  getFaculty: (id) => apiClient.get(`/faculties/${id}`),
  createFaculty: (data) => apiClient.post("/faculties", data),
  updateFaculty: (id, data) => apiClient.put(`/faculties/${id}`, data),
  deleteFaculty: (id) => apiClient.delete(`/faculties/${id}`),
};

// Session endpoints
export const session = {
  listSessions: (query) => apiClient.get("/sessions", { params: query }),
  getSession: (id) => apiClient.get(`/sessions/${id}`),
  createSession: (data) => apiClient.post("/sessions", data),
  updateSession: (id, data) => apiClient.put(`/sessions/${id}`, data),
  openSession: (id) => apiClient.post(`/sessions/${id}/open`),
  closeSession: (id) => apiClient.post(`/sessions/${id}/close`),
  cancelSession: (id) => apiClient.post(`/sessions/${id}/cancel`),
};

// Attendance endpoints
export const attendance = {
  listRecords: (query) =>
    apiClient.get("/attendance/records", { params: query }),
  getRecord: (id) => apiClient.get(`/attendance/records/${id}`),
  createRecords: (data) => apiClient.post("/attendance/records", data),
  updateRecord: (id, data) => apiClient.patch(`/attendance/records/${id}`, data),
};

// Course endpoints
export const course = {
  listCourses: (query) => apiClient.get("/courses", { params: query }),
  getCourse: (id) => apiClient.get(`/courses/${id}`),
  createCourse: (data) => apiClient.post("/courses", data),
  updateCourse: (id, data) => apiClient.put(`/courses/${id}`, data),
  deleteCourse: (id) => apiClient.delete(`/courses/${id}`),
};

// Department endpoints
export const department = {
  listDepartments: (query) => apiClient.get("/departments", { params: query }),
  getDepartment: (id) => apiClient.get(`/departments/${id}`),
  createDepartment: (data) => apiClient.post("/departments", data),
  updateDepartment: (id, data) => apiClient.put(`/departments/${id}`, data),
  deleteDepartment: (id) => apiClient.delete(`/departments/${id}`),
};

// Enrollment endpoints
export const enrollment = {
  listEnrollments: (query) => apiClient.get("/enrollments", { params: query }),
  getEnrollment: (id) => apiClient.get(`/enrollments/${id}`),
  createEnrollment: (data) => apiClient.post("/enrollments", data),
  updateEnrollment: (id, data) => apiClient.put(`/enrollments/${id}`, data),
};

// Face recognition endpoints
export const face = {
  createProfile: (data) => apiClient.post("/face/profiles", data),
  listProfiles: (query) => apiClient.get("/face/profiles", { params: query }),
  getProfile: (id) => apiClient.get(`/face/profiles/${id}`),
  enroll: (data) => apiClient.post("/face/enrollments", data),
  getEnrollment: (id) => apiClient.get(`/face/enrollments/${id}`),
  match: (data) => apiClient.post("/face/match", data),
  validateAttendance: (data) =>
    apiClient.post("/face/attendance-validate", data),
};

// GPS endpoints
export const gps = {
  verifyLocation: (data) => apiClient.post("/gps/verify", data),
  createGeofence: (data) => apiClient.post("/gps/geofences", data),
  updateGeofence: (id, data) => apiClient.put(`/gps/geofences/${id}`, data),
  listGeofences: (query) => apiClient.get("/gps/geofences", { params: query }),
  assignFacultyLocation: (data) =>
    apiClient.post("/gps/faculty-location", data),
};

// Liveness endpoints
export const liveness = {
  createChallenge: (data) => apiClient.post("/liveness/challenges", data),
  recordAttempt: (data) => apiClient.post("/liveness/attempts", data),
  listAttempts: (query) =>
    apiClient.get("/liveness/attempts", { params: query }),
  getAttempt: (id) => apiClient.get(`/liveness/attempts/${id}`),
};

// User endpoints
export const user = {
  listUsers: (query) => apiClient.get("/users", { params: query }),
  getUser: (id) => apiClient.get(`/users/${id}`),
  createUser: (data) => apiClient.post("/users", data),
  updateUser: (id, data) => apiClient.put(`/users/${id}`, data),
  deleteUser: (id) => apiClient.delete(`/users/${id}`),
};

// Academic Term endpoints
export const academicTerm = {
  listAcademicTerms: (query) => apiClient.get("/academic-terms", { params: query }),
  getAcademicTerm: (id) => apiClient.get(`/academic-terms/${id}`),
  createAcademicTerm: (data) => apiClient.post("/academic-terms", data),
  updateAcademicTerm: (id, data) => apiClient.put(`/academic-terms/${id}`, data),
};

// Timetable endpoints
export const timetable = {
  listTimetableEntries: (query) => apiClient.get("/timetables", { params: query }),
  getMyTimetable: (query) => apiClient.get("/timetables/my-timetable", { params: query }),
  getTimetableEntry: (id) => apiClient.get(`/timetables/${id}`),
  createTimetableEntry: (data) => apiClient.post("/timetables", data),
  updateTimetableEntry: (id, data) => apiClient.put(`/timetables/${id}`, data),
  deleteTimetableEntry: (id) => apiClient.delete(`/timetables/${id}`),
};

// Analytics endpoints
export const analytics = {
  getDashboardStats: () => apiClient.get("/analytics/dashboard-stats"),
  getReports: () => apiClient.get("/analytics/reports"),
  getAlerts: (params) => apiClient.get("/analytics/alerts", { params }),
  triggerWarnings: (data) => apiClient.post("/analytics/trigger-warnings", data),
  getProxySummary: () => apiClient.get("/analytics/proxy-summary"),
};

// OD Leave endpoints
export const odLeave = {
  submitRequest: (data) => apiClient.post("/od-leaves", data),
  listRequests: (query) => apiClient.get("/od-leaves", { params: query }),
  getRequest: (id) => apiClient.get(`/od-leaves/${id}`),
  actionRequest: (id, data) => apiClient.put(`/od-leaves/${id}/action`, data),
  overrideRequest: (id, data) => apiClient.put(`/od-leaves/${id}/override`, data),
};

// Course Allocation endpoints
export const courseAllocation = {
  listAllocations: (query) => apiClient.get("/course-allocations", { params: query }),
  getAllocation: (id) => apiClient.get(`/course-allocations/${id}`),
  createAllocation: (data) => apiClient.post("/course-allocations", data),
  updateAllocation: (id, data) => apiClient.put(`/course-allocations/${id}`, data),
  deleteAllocation: (id) => apiClient.delete(`/course-allocations/${id}`),
};

// Gradebook endpoints
export const gradebook = {
  listGrades: (query) => apiClient.get("/gradebook", { params: query }),
  getTranscript: (query) => apiClient.get("/gradebook/transcript", { params: query }),
  saveGrade: (data) => apiClient.post("/gradebook", data),
  saveBulkGrades: (data) => apiClient.post("/gradebook/bulk", data),
};

// Settings endpoints
export const settings = {
  getSettings: () => apiClient.get("/settings"),
  updateSettings: (data) => apiClient.put("/settings", data),
};

// Document endpoints
export const documents = {
  getTemplates: () => apiClient.get("/documents/templates"),
  saveTemplate: (data) => apiClient.put("/documents/templates", data),
  createRequest: (data) => apiClient.post("/documents/requests", data),
  getRequests: () => apiClient.get("/documents/requests"),
  approveRequest: (id) => apiClient.patch(`/documents/requests/${id}/approve`),
  rejectRequest: (id, data) => apiClient.patch(`/documents/requests/${id}/reject`, data),
};

// Event endpoints
export const events = {
  createEvent: (data) => apiClient.post("/events", data),
  getEvents: () => apiClient.get("/events"),
  deleteEvent: (id) => apiClient.delete(`/events/${id}`),
};

// Parent endpoints
export const parent = {
  getChildren: () => apiClient.get("/parents/children"),
  getChildDashboard: (studentId) => apiClient.get(`/parents/children/${studentId}/dashboard`),
};

// Placement endpoints
export const placement = {
  createCompany: (data) => apiClient.post("/placements/companies", data),
  getCompanies: () => apiClient.get("/placements/companies"),
  createDrive: (data) => apiClient.post("/placements/drives", data),
  getDrives: () => apiClient.get("/placements/drives"),
  applyDrive: (driveId, data) => apiClient.post(`/placements/drives/${driveId}/apply`, data),
  getApplications: (query) => apiClient.get("/placements/applications", { params: query }),
  updateApplicationStatus: (id, data) => apiClient.patch(`/placements/applications/${id}/status`, data),
  getAnalytics: () => apiClient.get("/placements/analytics"),
};

// Fee endpoints
export const fees = {
  createStructure: (data) => apiClient.post("/fees/structures", data),
  getStructures: () => apiClient.get("/fees/structures"),
  getBalances: (query) => apiClient.get("/fees/balances", { params: query }),
  recordPayment: (data) => apiClient.post("/fees/payments", data),
};

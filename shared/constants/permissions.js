const PERMISSIONS = Object.freeze({
  DASHBOARD_VIEW: "dashboard:view",

  USER_READ: "user:read",
  USER_CREATE: "user:create",
  USER_UPDATE: "user:update",
  USER_DELETE: "user:delete",
  USER_RESTORE: "user:restore",
  ROLE_MANAGE: "role:manage",

  STUDENT_READ: "student:read",
  STUDENT_CREATE: "student:create",
  STUDENT_UPDATE: "student:update",
  STUDENT_DELETE: "student:delete",
  STUDENT_IMPORT: "student:import",

  FACULTY_READ: "faculty:read",
  FACULTY_CREATE: "faculty:create",
  FACULTY_UPDATE: "faculty:update",
  FACULTY_DELETE: "faculty:delete",
  FACULTY_IMPORT: "faculty:import",

  DEPARTMENT_READ: "department:read",
  DEPARTMENT_MANAGE: "department:manage",
  COURSE_READ: "course:read",
  COURSE_MANAGE: "course:manage",
  TIMETABLE_READ: "timetable:read",
  TIMETABLE_MANAGE: "timetable:manage",

  SESSION_READ: "session:read",
  SESSION_CREATE: "session:create",
  SESSION_UPDATE: "session:update",
  SESSION_CLOSE: "session:close",

  ATTENDANCE_READ: "attendance:read",
  ATTENDANCE_MARK: "attendance:mark",
  ATTENDANCE_OVERRIDE: "attendance:override",
  ATTENDANCE_EXPORT: "attendance:export",

  FACE_ENROLL: "face:enroll",
  FACE_VERIFY: "face:verify",
  FACE_MANAGE: "face:manage",

  GPS_VERIFY: "gps:verify",
  GEOFENCE_MANAGE: "geofence:manage",

  LIVENESS_VERIFY: "liveness:verify",
  LIVENESS_MANAGE: "liveness:manage",

  OD_READ: "od:read",
  OD_CREATE: "od:create",
  OD_APPROVE: "od:approve",
  OD_REJECT: "od:reject",
  OD_MANAGE: "od:manage",

  ANALYTICS_READ: "analytics:read",
  REPORT_READ: "report:read",
  REPORT_EXPORT: "report:export",

  ERP_SYNC_READ: "erp-sync:read",
  ERP_SYNC_MANAGE: "erp-sync:manage",
  ERP_SYNC_RUN: "erp-sync:run",

  NOTIFICATION_READ: "notification:read",
  NOTIFICATION_SEND: "notification:send",
  NOTIFICATION_MANAGE: "notification:manage",

  AUDIT_READ: "audit:read",
  SETTINGS_READ: "settings:read",
  SETTINGS_MANAGE: "settings:manage"
});

const STUDENT_PERMISSIONS = Object.freeze([
  PERMISSIONS.DASHBOARD_VIEW,
  PERMISSIONS.ATTENDANCE_READ,
  PERMISSIONS.ATTENDANCE_MARK,
  PERMISSIONS.FACE_ENROLL,
  PERMISSIONS.FACE_VERIFY,
  PERMISSIONS.GPS_VERIFY,
  PERMISSIONS.LIVENESS_VERIFY,
  PERMISSIONS.OD_READ,
  PERMISSIONS.OD_CREATE,
  PERMISSIONS.NOTIFICATION_READ,
  PERMISSIONS.COURSE_READ,
  PERMISSIONS.TIMETABLE_READ
]);

const FACULTY_PERMISSIONS = Object.freeze([
  PERMISSIONS.DASHBOARD_VIEW,
  PERMISSIONS.STUDENT_READ,
  PERMISSIONS.COURSE_READ,
  PERMISSIONS.TIMETABLE_READ,
  PERMISSIONS.SESSION_READ,
  PERMISSIONS.SESSION_CREATE,
  PERMISSIONS.SESSION_UPDATE,
  PERMISSIONS.SESSION_CLOSE,
  PERMISSIONS.ATTENDANCE_READ,
  PERMISSIONS.ATTENDANCE_OVERRIDE,
  PERMISSIONS.ATTENDANCE_EXPORT,
  PERMISSIONS.OD_READ,
  PERMISSIONS.OD_APPROVE,
  PERMISSIONS.OD_REJECT,
  PERMISSIONS.ANALYTICS_READ,
  PERMISSIONS.REPORT_READ,
  PERMISSIONS.REPORT_EXPORT,
  PERMISSIONS.NOTIFICATION_READ
]);

const ADMIN_PERMISSIONS = Object.freeze(Object.values(PERMISSIONS));

const PERMISSION_VALUES = Object.freeze(Object.values(PERMISSIONS));

module.exports = {
  PERMISSIONS,
  PERMISSION_VALUES,
  STUDENT_PERMISSIONS,
  FACULTY_PERMISSIONS,
  ADMIN_PERMISSIONS
};

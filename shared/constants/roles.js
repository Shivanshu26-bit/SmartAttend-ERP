const {
  ADMIN_PERMISSIONS,
  FACULTY_PERMISSIONS,
  STUDENT_PERMISSIONS
} = require("./permissions");

const ROLES = Object.freeze({
  STUDENT: "STUDENT",
  FACULTY: "FACULTY",
  ADMIN: "ADMIN"
});

const ROLE_VALUES = Object.freeze(Object.values(ROLES));

const ROLE_LABELS = Object.freeze({
  [ROLES.STUDENT]: "Student",
  [ROLES.FACULTY]: "Faculty",
  [ROLES.ADMIN]: "Administrator"
});

const ROLE_PERMISSIONS = Object.freeze({
  [ROLES.STUDENT]: STUDENT_PERMISSIONS,
  [ROLES.FACULTY]: FACULTY_PERMISSIONS,
  [ROLES.ADMIN]: ADMIN_PERMISSIONS
});

const getDefaultPermissionsForRole = (role) => ROLE_PERMISSIONS[role] || [];

module.exports = {
  ROLES,
  ROLE_VALUES,
  ROLE_LABELS,
  ROLE_PERMISSIONS,
  getDefaultPermissionsForRole
};

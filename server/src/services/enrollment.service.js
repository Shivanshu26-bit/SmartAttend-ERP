const EnrollmentRepository = require("../repositories/enrollment.repository");
const ApiError = require("../utils/ApiError");

const normalizePaginationOptions = (query) => ({
  page: Number(query.page) || 1,
  limit: Math.min(Math.max(Number(query.limit) || 20, 1), 100),
  sort: query.sort || "enrolledAt",
  lean: true,
});

const listEnrollments = async (query) => {
  const filter = {};

  if (query.student) {
    filter.student = query.student;
  }

  if (query.course) {
    filter.course = query.course;
  }

  if (query.academicTerm) {
    filter.academicTerm = query.academicTerm;
  }

  if (query.status) {
    filter.status = query.status;
  }

  if (query.section) {
    filter.section = query.section;
  }

  const options = normalizePaginationOptions(query);
  options.populate = ["course", { path: "student", populate: { path: "user" } }];

  if (query.search) {
    filter.$text = { $search: query.search };
    options.sort = { score: { $meta: "textScore" } };
  }

  return EnrollmentRepository.paginate(filter, options);
};

const createEnrollment = async (payload) => {
  try {
    return await EnrollmentRepository.create(payload);
  } catch (error) {
    if (error.code === 11000) {
      throw ApiError.badRequest(
        "Enrollment already exists for this student, course, term, and section",
      );
    }
    throw error;
  }
};

const getEnrollmentById = async (id) => {
  return EnrollmentRepository.requireById(id, { lean: true });
};

const updateEnrollment = async (id, update) => {
  return EnrollmentRepository.requireUpdateById(id, update, {
    new: true,
    runValidators: true,
    context: "query",
    lean: true,
  });
};

const deleteEnrollment = async (id) => {
  return EnrollmentRepository.softDeleteById(id);
};

module.exports = {
  listEnrollments,
  createEnrollment,
  getEnrollmentById,
  updateEnrollment,
  deleteEnrollment,
};

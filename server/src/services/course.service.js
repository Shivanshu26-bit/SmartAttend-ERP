const CourseRepository = require("../repositories/course.repository");

const normalizePaginationOptions = (query) => ({
  page: Number(query.page) || 1,
  limit: Math.min(Math.max(Number(query.limit) || 20, 1), 100),
  sort: query.sort || "code",
  lean: true,
});

const listCourses = async (query) => {
  const filter = {};

  if (query._ids) {
    filter._id = { $in: query._ids };
  }

  if (query.department) {
    filter.department = query.department;
  }

  if (query.semester) {
    filter.semester = query.semester;
  }

  if (query.status) {
    filter.status = query.status;
  }

  if (query.courseType) {
    filter.courseType = query.courseType;
  }

  if (query.academicLevel) {
    filter.academicLevel = query.academicLevel;
  }

  const options = normalizePaginationOptions(query);

  if (query.search) {
    filter.$text = { $search: query.search };
    options.sort = { score: { $meta: "textScore" } };
  }

  return CourseRepository.paginate(filter, options);
};

const createCourse = async (payload) => {
  return CourseRepository.create(payload);
};

const getCourseById = async (id) => {
  return CourseRepository.requireById(id, { lean: true });
};

const updateCourse = async (id, update) => {
  return CourseRepository.requireUpdateById(id, update, {
    new: true,
    runValidators: true,
    context: "query",
    lean: true,
  });
};

const deleteCourse = async (id) => {
  return CourseRepository.softDeleteById(id);
};

module.exports = {
  listCourses,
  createCourse,
  getCourseById,
  updateCourse,
  deleteCourse,
};

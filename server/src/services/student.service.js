const StudentRepository = require("../repositories/student.repository");

const normalizePaginationOptions = (query) => ({
  page: Number(query.page) || 1,
  limit: Math.min(Math.max(Number(query.limit) || 20, 1), 100),
  sort: query.sort || "rollNumber",
  lean: true,
});

const listStudents = async (query) => {
  const filter = {};

  if (query.department) {
    filter.department = query.department;
  }

  if (query.status) {
    filter.status = query.status;
  }

  if (query.rollNumber) {
    filter.rollNumber = query.rollNumber;
  }

  if (query.registrationNumber) {
    filter.registrationNumber = query.registrationNumber;
  }

  if (query.batchYear) {
    filter.batchYear = Number(query.batchYear);
  }

  if (query._id) {
    filter._id = query._id;
  }

  if (query.user) {
    filter.user = query.user;
  }

  const options = normalizePaginationOptions(query);

  if (query.search) {
    filter.$text = { $search: query.search };
    options.sort = { score: { $meta: "textScore" } };
  }

  return StudentRepository.paginate(filter, options);
};

const createStudent = async (payload) => {
  return StudentRepository.create(payload);
};

const getStudentById = async (id) => {
  return StudentRepository.requireById(id, { lean: true });
};

const updateStudent = async (id, update) => {
  return StudentRepository.requireUpdateById(id, update, {
    new: true,
    runValidators: true,
    context: "query",
    lean: true,
  });
};

const deleteStudent = async (id) => {
  return StudentRepository.softDeleteById(id);
};

module.exports = {
  listStudents,
  createStudent,
  getStudentById,
  updateStudent,
  deleteStudent,
};

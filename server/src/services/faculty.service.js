const FacultyRepository = require("../repositories/faculty.repository");

const normalizePaginationOptions = (query) => ({
  page: Number(query.page) || 1,
  limit: Math.min(Math.max(Number(query.limit) || 20, 1), 100),
  sort: query.sort || "employeeId",
  lean: true,
});

const listFaculties = async (query) => {
  const filter = {};

  if (query.department) {
    filter.department = query.department;
  }

  if (query.status) {
    filter.status = query.status;
  }

  if (query.designation) {
    filter.designation = query.designation;
  }

  if (query.employeeId) {
    filter.employeeId = query.employeeId;
  }

  const options = normalizePaginationOptions(query);

  if (query.search) {
    filter.$text = { $search: query.search };
    options.sort = { score: { $meta: "textScore" } };
  }

  return FacultyRepository.paginate(filter, options);
};

const createFaculty = async (payload) => {
  return FacultyRepository.create(payload);
};

const getFacultyById = async (id) => {
  return FacultyRepository.requireById(id, { lean: true });
};

const updateFaculty = async (id, update) => {
  return FacultyRepository.requireUpdateById(id, update, {
    new: true,
    runValidators: true,
    context: "query",
    lean: true,
  });
};

const deleteFaculty = async (id) => {
  return FacultyRepository.softDeleteById(id);
};

module.exports = {
  listFaculties,
  createFaculty,
  getFacultyById,
  updateFaculty,
  deleteFaculty,
};

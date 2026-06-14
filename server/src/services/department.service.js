const DepartmentRepository = require("../repositories/department.repository");

const normalizePaginationOptions = (query) => ({
  page: Number(query.page) || 1,
  limit: Math.min(Math.max(Number(query.limit) || 20, 1), 100),
  sort: query.sort || "name",
  lean: true,
});

const listDepartments = async (query) => {
  const filter = {};

  if (query.type) {
    filter.type = query.type;
  }

  if (query.status) {
    filter.status = query.status;
  }

  if (query.school) {
    filter.school = query.school;
  }

  if (query._id) {
    filter._id = query._id;
  }

  const options = normalizePaginationOptions(query);

  if (query.search) {
    filter.$text = { $search: query.search };
    options.sort = { score: { $meta: "textScore" } };
  }

  return DepartmentRepository.paginate(filter, options);
};

const createDepartment = async (payload) => {
  return DepartmentRepository.create(payload);
};

const getDepartmentById = async (id) => {
  return DepartmentRepository.requireById(id, { lean: true });
};

const updateDepartment = async (id, update) => {
  return DepartmentRepository.requireUpdateById(id, update, {
    new: true,
    runValidators: true,
    context: "query",
    lean: true,
  });
};

const deleteDepartment = async (id) => {
  return DepartmentRepository.softDeleteById(id);
};

module.exports = {
  listDepartments,
  createDepartment,
  getDepartmentById,
  updateDepartment,
  deleteDepartment,
};

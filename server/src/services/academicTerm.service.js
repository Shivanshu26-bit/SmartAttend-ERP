const AcademicTermRepository = require("../repositories/academicTerm.repository");

const normalizePaginationOptions = (query) => ({
  page: Number(query.page) || 1,
  limit: Math.min(Math.max(Number(query.limit) || 20, 1), 100),
  sort: query.sort || "academicYear",
  lean: true,
});

const listAcademicTerms = async (query) => {
  const filter = {};

  if (query.academicYear) {
    filter.academicYear = query.academicYear;
  }

  if (query.termType) {
    filter.termType = query.termType;
  }

  if (query.status) {
    filter.status = query.status;
  }

  if (query.isCurrent !== undefined) {
    filter.isCurrent = query.isCurrent === "true" || query.isCurrent === true;
  }

  const options = normalizePaginationOptions(query);

  if (query.search) {
    filter.$text = { $search: query.search };
    options.sort = { score: { $meta: "textScore" } };
  }

  return AcademicTermRepository.paginate(filter, options);
};

const createAcademicTerm = async (payload) => {
  if (payload.isCurrent) {
    await AcademicTermRepository.model.updateMany(
      { isCurrent: true, isDeleted: false },
      { $set: { isCurrent: false } },
    );
  }

  return AcademicTermRepository.create(payload);
};

const getAcademicTermById = async (id) => {
  return AcademicTermRepository.requireById(id, { lean: true });
};

const updateAcademicTerm = async (id, update) => {
  if (update.isCurrent) {
    await AcademicTermRepository.model.updateMany(
      { isCurrent: true, _id: { $ne: id }, isDeleted: false },
      { $set: { isCurrent: false } },
    );
  }

  return AcademicTermRepository.requireUpdateById(id, update, {
    new: true,
    runValidators: true,
    context: "query",
    lean: true,
  });
};

const deleteAcademicTerm = async (id) => {
  return AcademicTermRepository.softDeleteById(id);
};

module.exports = {
  listAcademicTerms,
  createAcademicTerm,
  getAcademicTermById,
  updateAcademicTerm,
  deleteAcademicTerm,
};

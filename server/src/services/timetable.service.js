const TimetableRepository = require("../repositories/timetable.repository");

const normalizePaginationOptions = (query) => ({
  page: Number(query.page) || 1,
  limit: Math.min(Math.max(Number(query.limit) || 20, 1), 100),
  sort: query.sort || "academicTerm",
  lean: true,
});

const listTimetableEntries = async (query) => {
  const filter = {};

  if (query.academicTerm) {
    filter.academicTerm = query.academicTerm;
  }

  if (query.course) {
    filter.course = query.course;
  }

  if (query.section) {
    filter.section = query.section;
  }

  if (query.dayOfWeek !== undefined) {
    filter.dayOfWeek = Number(query.dayOfWeek);
  }

  if (query.faculty) {
    filter.faculty = query.faculty;
  }

  const options = normalizePaginationOptions(query);

  if (query.search) {
    filter.$text = { $search: query.search };
    options.sort = { score: { $meta: "textScore" } };
  }

  return TimetableRepository.paginate(filter, options);
};

const createTimetableEntry = async (payload) => {
  return TimetableRepository.create(payload);
};

const getTimetableEntryById = async (id) => {
  return TimetableRepository.requireById(id, { lean: true });
};

const updateTimetableEntry = async (id, update) => {
  return TimetableRepository.requireUpdateById(id, update, {
    new: true,
    runValidators: true,
    context: "query",
    lean: true,
  });
};

const deleteTimetableEntry = async (id) => {
  return TimetableRepository.softDeleteById(id);
};

module.exports = {
  listTimetableEntries,
  createTimetableEntry,
  getTimetableEntryById,
  updateTimetableEntry,
  deleteTimetableEntry,
};

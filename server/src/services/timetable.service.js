const TimetableRepository = require("../repositories/timetable.repository");

const normalizePaginationOptions = (query) => ({
  page: Number(query.page) || 1,
  limit: Math.min(Math.max(Number(query.limit) || 20, 1), 100),
  sort: query.sort || "academicTerm",
  lean: true,
});

const POPULATE_OPTIONS = [
  { path: "academicTerm", select: "code name academicYear" },
  { path: "department", select: "code name" },
  { path: "program", select: "code name level" },
  { path: "course", select: "code title" },
  { path: "faculty", select: "employeeId designation", populate: { path: "user", select: "firstName lastName email" } },
];

const listTimetableEntries = async (query) => {
  const filter = {};

  if (query.academicTerm) {
    filter.academicTerm = query.academicTerm;
  }

  if (query.course) {
    filter.course = query.course;
  }

  if (query.department) {
    filter.department = query.department;
  }

  if (query.program) {
    filter.program = query.program;
  }

  if (query.section) {
    filter.section = query.section;
  }

  if (query.dayOfWeek !== undefined && query.dayOfWeek !== "") {
    filter.dayOfWeek = query.dayOfWeek;
  }

  if (query.faculty) {
    filter.faculty = query.faculty;
  }

  const options = normalizePaginationOptions(query);
  options.populate = POPULATE_OPTIONS;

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
  return TimetableRepository.requireById(id, { lean: true, populate: POPULATE_OPTIONS });
};

const updateTimetableEntry = async (id, update) => {
  return TimetableRepository.requireUpdateById(id, update, {
    new: true,
    runValidators: true,
    context: "query",
    lean: true,
  });
};

const Student = require("../models/Student.model");
const Faculty = require("../models/Faculty.model");
const AcademicTerm = require("../models/AcademicTerm.model");
const Timetable = require("../models/Timetable.model");

const deleteTimetableEntry = async (id) => {
  return TimetableRepository.softDeleteById(id);
};

const getMyTimetable = async (user, query = {}) => {
  let academicTermId = query.academicTerm;
  if (!academicTermId) {
    const currentTerm = await AcademicTerm.findOne({ isCurrent: true, isDeleted: false });
    if (currentTerm) {
      academicTermId = currentTerm._id;
    }
  }

  if (!academicTermId) {
    return [];
  }

  const filter = {
    academicTerm: academicTermId,
    isDeleted: false,
    status: "ACTIVE",
  };

  if (user.role === "STUDENT") {
    const student = await Student.findOne({ user: user._id, isDeleted: false });
    if (!student) {
      throw new Error("Student profile not found");
    }
    filter.department = student.department;
    if (student.program) {
      filter.program = student.program;
    }
    if (student.section) {
      filter.section = student.section;
    }
    if (student.currentSemester) {
      filter.semester = student.currentSemester;
    }
    if (student.batchYear) {
      filter.batchYear = student.batchYear;
    }
  } else if (user.role === "FACULTY") {
    const faculty = await Faculty.findOne({ user: user._id, isDeleted: false });
    if (!faculty) {
      throw new Error("Faculty profile not found");
    }
    filter.faculty = faculty._id;
  } else {
    throw new Error("Timetable is only available for students and faculty");
  }

  return Timetable.find(filter)
    .populate([
      { path: "academicTerm", select: "code name academicYear" },
      { path: "department", select: "code name" },
      { path: "program", select: "code name level" },
      { path: "course", select: "code title" },
      { path: "faculty", select: "employeeId designation", populate: { path: "user", select: "firstName lastName email" } },
    ])
    .lean();
};

module.exports = {
  listTimetableEntries,
  createTimetableEntry,
  getTimetableEntryById,
  updateTimetableEntry,
  deleteTimetableEntry,
  getMyTimetable,
};

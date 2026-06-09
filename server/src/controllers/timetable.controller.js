const timetableService = require("../services/timetable.service");
const ApiResponse = require("../utils/ApiResponse");

const listTimetableEntries = async (req, res, next) => {
  try {
    const result = await timetableService.listTimetableEntries(req.query);
    ApiResponse.paginated(
      res,
      result.items,
      result.pagination,
      "Timetable entries loaded successfully",
    );
  } catch (error) {
    next(error);
  }
};

const createTimetableEntry = async (req, res, next) => {
  try {
    const timetableEntry = await timetableService.createTimetableEntry(
      req.body,
    );
    ApiResponse.created(
      res,
      timetableEntry,
      "Timetable entry created successfully",
    );
  } catch (error) {
    next(error);
  }
};

const getTimetableEntryById = async (req, res, next) => {
  try {
    const timetableEntry = await timetableService.getTimetableEntryById(
      req.params.id,
    );
    ApiResponse.ok(res, timetableEntry, "Timetable entry loaded successfully");
  } catch (error) {
    next(error);
  }
};

const updateTimetableEntry = async (req, res, next) => {
  try {
    const timetableEntry = await timetableService.updateTimetableEntry(
      req.params.id,
      req.body,
    );
    ApiResponse.ok(res, timetableEntry, "Timetable entry updated successfully");
  } catch (error) {
    next(error);
  }
};

const deleteTimetableEntry = async (req, res, next) => {
  try {
    await timetableService.deleteTimetableEntry(req.params.id);
    ApiResponse.noContent(res);
  } catch (error) {
    next(error);
  }
};

const getMyTimetable = async (req, res, next) => {
  try {
    const timetable = await timetableService.getMyTimetable(req.user, req.query);
    ApiResponse.ok(res, timetable, "My timetable loaded successfully");
  } catch (error) {
    next(error);
  }
};

module.exports = {
  listTimetableEntries,
  createTimetableEntry,
  getTimetableEntryById,
  updateTimetableEntry,
  deleteTimetableEntry,
  getMyTimetable,
};

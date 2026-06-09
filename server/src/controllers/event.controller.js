const AcademicEvent = require("../models/AcademicEvent.model");
const Student = require("../models/Student.model");
const Faculty = require("../models/Faculty.model");
const ApiResponse = require("../utils/ApiResponse");
const ApiError = require("../utils/ApiError");

const createEvent = async (req, res, next) => {
  try {
    const { title, description, type, startDate, endDate, department, section } = req.body;
    if (!title || !type || !startDate || !endDate) {
      throw ApiError.badRequest("Title, type, startDate, and endDate are required");
    }

    const event = await AcademicEvent.create({
      title,
      description,
      type,
      startDate: new Date(startDate),
      endDate: new Date(endDate),
      department: department || null,
      section: section ? section.toUpperCase() : null,
      createdBy: req.user._id,
    });

    ApiResponse.created(res, event, "Academic event created successfully");
  } catch (error) {
    next(error);
  }
};

const getEvents = async (req, res, next) => {
  try {
    const filter = {};

    // Filter based on user profile if student or faculty
    if (req.auth.role === "STUDENT") {
      const student = await Student.findOne({ user: req.user._id });
      if (student) {
        filter.$or = [
          { department: null }, // Global events
          { department: student.department },
        ];
      }
    } else if (req.auth.role === "FACULTY") {
      const faculty = await Faculty.findOne({ user: req.user._id });
      if (faculty) {
        filter.$or = [
          { department: null },
          { department: faculty.department },
        ];
      }
    }

    const events = await AcademicEvent.find(filter)
      .populate("department", "name code")
      .sort({ startDate: 1 });

    ApiResponse.ok(res, events, "Events loaded successfully");
  } catch (error) {
    next(error);
  }
};

const deleteEvent = async (req, res, next) => {
  try {
    const { id } = req.params;
    const event = await AcademicEvent.findByIdAndDelete(id);
    if (!event) {
      throw ApiError.notFound("Event not found");
    }
    ApiResponse.noContent(res);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createEvent,
  getEvents,
  deleteEvent,
};

const DocumentRequest = require("../models/DocumentRequest.model");
const DocumentTemplate = require("../models/DocumentTemplate.model");
const Student = require("../models/Student.model");
const ApiResponse = require("../utils/ApiResponse");
const ApiError = require("../utils/ApiError");

const fillTemplate = (template, data) => {
  let content = template;
  Object.keys(data).forEach((key) => {
    const regex = new RegExp(`{{${key}}}`, "g");
    content = content.replace(regex, data[key] !== undefined ? data[key] : "");
  });
  return content;
};

const getDefaultTemplates = () => [
  {
    type: "BONAFIDE",
    title: "BONAFIDE STUDENT CERTIFICATE",
    bodyTemplate: "This is to certify that {{studentName}}, son/daughter of {{guardianName}}, holding Roll Number {{rollNumber}}, is a bonafide student of {{program}} (Section {{section}}, Semester {{semester}}) at our university. This certificate is issued for the purpose of {{reason}}.",
    signatureName: "Registrar Office",
  },
  {
    type: "NOC",
    title: "NO OBJECTION CERTIFICATE (NOC)",
    bodyTemplate: "This is to state that our institution has No Objection to {{studentName}}, holding Roll Number {{rollNumber}}, pursuing {{reason}}. The student is currently enrolled in {{program}} (Section {{section}}, Semester {{semester}}) and is in good academic standing.",
    signatureName: "Dean of Academics",
  },
];

const getTemplates = async (req, res, next) => {
  try {
    let templates = await DocumentTemplate.find({});
    if (templates.length === 0) {
      templates = await DocumentTemplate.insertMany(getDefaultTemplates());
    }
    ApiResponse.ok(res, templates, "Document templates loaded successfully");
  } catch (error) {
    next(error);
  }
};

const saveTemplate = async (req, res, next) => {
  try {
    const { type, title, bodyTemplate, signatureName } = req.body;
    if (!type || !title || !bodyTemplate) {
      throw ApiError.badRequest("Type, title, and bodyTemplate are required");
    }

    const template = await DocumentTemplate.findOneAndUpdate(
      { type },
      { title, bodyTemplate, signatureName },
      { new: true, upsert: true }
    );

    ApiResponse.ok(res, template, "Template saved successfully");
  } catch (error) {
    next(error);
  }
};

const createRequest = async (req, res, next) => {
  try {
    const { type, reason } = req.body;
    if (!type || !reason) {
      throw ApiError.badRequest("Type and reason are required");
    }

    const student = await Student.findOne({ user: req.user._id, isDeleted: false });
    if (!student) {
      throw ApiError.notFound("Student profile not found");
    }

    const docReq = await DocumentRequest.create({
      student: student._id,
      type,
      reason,
      status: "PENDING",
    });

    ApiResponse.created(res, docReq, "Document request submitted successfully");
  } catch (error) {
    next(error);
  }
};

const getRequests = async (req, res, next) => {
  try {
    let filter = {};
    if (req.auth.role === "STUDENT") {
      const student = await Student.findOne({ user: req.user._id });
      if (!student) {
        throw ApiError.notFound("Student profile not found");
      }
      filter.student = student._id;
    }

    const requests = await DocumentRequest.find(filter)
      .populate({
        path: "student",
        populate: { path: "user", select: "firstName lastName email" },
      })
      .sort({ createdAt: -1 });

    ApiResponse.ok(res, requests, "Document requests loaded successfully");
  } catch (error) {
    next(error);
  }
};

const approveRequest = async (req, res, next) => {
  try {
    const { id } = req.params;
    const docReq = await DocumentRequest.findById(id).populate({
      path: "student",
      populate: { path: "user", select: "firstName lastName" },
    });

    if (!docReq) {
      throw ApiError.notFound("Document request not found");
    }

    let template = await DocumentTemplate.findOne({ type: docReq.type });
    if (!template) {
      // Seed default if missing
      const defaults = getDefaultTemplates();
      const match = defaults.find((d) => d.type === docReq.type);
      template = await DocumentTemplate.create(match);
    }

    const data = {
      studentName: docReq.student.user ? `${docReq.student.user.firstName} ${docReq.student.user.lastName}` : "Student",
      guardianName: docReq.student.guardian?.name || "Guardian",
      rollNumber: docReq.student.rollNumber || "",
      program: docReq.student.program?.name || "",
      section: docReq.student.section || "",
      semester: docReq.student.currentSemester || "",
      reason: docReq.reason || "",
      date: new Date().toLocaleDateString(),
    };

    docReq.generatedContent = fillTemplate(template.bodyTemplate, data);
    docReq.status = "APPROVED";
    docReq.approvedBy = req.user._id;
    docReq.approvedAt = new Date();

    await docReq.save();
    ApiResponse.ok(res, docReq, "Document request approved and generated successfully");
  } catch (error) {
    next(error);
  }
};

const rejectRequest = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { rejectionReason } = req.body;

    const docReq = await DocumentRequest.findById(id);
    if (!docReq) {
      throw ApiError.notFound("Document request not found");
    }

    docReq.status = "REJECTED";
    docReq.rejectionReason = rejectionReason || "Rejected by administration";
    docReq.approvedBy = req.user._id;
    docReq.approvedAt = new Date();

    await docReq.save();
    ApiResponse.ok(res, docReq, "Document request rejected");
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getTemplates,
  saveTemplate,
  createRequest,
  getRequests,
  approveRequest,
  rejectRequest,
};

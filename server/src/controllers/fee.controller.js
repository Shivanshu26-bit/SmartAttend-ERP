const FeeStructure = require("../models/FeeStructure.model");
const FeePayment = require("../models/FeePayment.model");
const Student = require("../models/Student.model");
const ApiResponse = require("../utils/ApiResponse");
const ApiError = require("../utils/ApiError");

// Create Structure
const createFeeStructure = async (req, res, next) => {
  try {
    const structure = await FeeStructure.create(req.body);
    ApiResponse.created(res, structure, "Fee structure created successfully.");
  } catch (error) {
    next(error);
  }
};

const listFeeStructures = async (req, res, next) => {
  try {
    const structures = await FeeStructure.find({ isDeleted: false });
    ApiResponse.ok(res, structures, "Fee structures loaded successfully.");
  } catch (error) {
    next(error);
  }
};

// Calculate Outstanding Balances (including auto-fine logic)
const calculateOutstanding = (structure, payment) => {
  const amountPaid = payment ? payment.amountPaid : 0;
  const scholarship = payment ? payment.scholarship : 0;
  const concession = payment ? payment.concession : 0;
  const finePaid = payment ? payment.finePaid : 0;

  const subtotal = structure.tuitionFee + structure.examFee + structure.otherCharges - scholarship - concession;
  
  let outstanding = subtotal - amountPaid;
  if (outstanding < 0) outstanding = 0;

  // Auto fine calculation
  let accruedFine = 0;
  if (outstanding > 0 && new Date() > new Date(structure.dueDate)) {
    const daysOverdue = Math.floor((new Date() - new Date(structure.dueDate)) / (1000 * 60 * 60 * 24));
    accruedFine = daysOverdue * (structure.finePerDay || 50);
  }

  const netOutstanding = outstanding + accruedFine - finePaid;

  return {
    subtotal,
    amountPaid,
    scholarship,
    concession,
    accruedFine,
    finePaid,
    netOutstanding: netOutstanding > 0 ? netOutstanding : 0
  };
};

// Get outstanding status for a student
const getOutstandingBalance = async (req, res, next) => {
  try {
    let studentId = req.query.studentId;

    if (req.user.role === "STUDENT") {
      const student = await Student.findOne({ user: req.user.id });
      if (!student) {
        throw ApiError.notFound("Student profile not found.");
      }
      studentId = student._id;
    }

    if (!studentId) {
      throw ApiError.badRequest("Student ID is required.");
    }

    const studentProfile = await Student.findById(studentId);
    if (!studentProfile) {
      throw ApiError.notFound("Student profile not found.");
    }

    // Load active structures for this student's program and semester
    const structures = await FeeStructure.find({
      programCode: studentProfile.program?.code || "BTECH_CSE",
      semester: studentProfile.currentSemester,
      isDeleted: false
    });

    const results = [];
    for (const struct of structures) {
      const payment = await FeePayment.findOne({
        student: studentId,
        feeStructure: struct._id,
        isDeleted: false
      });

      const calculation = calculateOutstanding(struct, payment);
      results.push({
        feeStructure: struct,
        payment,
        calculation
      });
    }

    ApiResponse.ok(res, results, "Fee balances loaded successfully.");
  } catch (error) {
    next(error);
  }
};

// Record payment from Student or Officer
const recordPayment = async (req, res, next) => {
  try {
    const { studentId, feeStructureId, amountPaid, scholarship, concession, paymentMethod } = req.body;

    const struct = await FeeStructure.findById(feeStructureId);
    if (!struct) {
      throw ApiError.notFound("Fee structure not found.");
    }

    let payment = await FeePayment.findOne({
      student: studentId,
      feeStructure: feeStructureId,
      isDeleted: false
    });

    if (!payment) {
      payment = new FeePayment({
        student: studentId,
        feeStructure: feeStructureId,
        amountPaid: 0,
        scholarship: scholarship || 0,
        concession: concession || 0,
        paymentMethod: paymentMethod || "UPI",
        status: "DUE"
      });
    } else {
      if (scholarship !== undefined) payment.scholarship = scholarship;
      if (concession !== undefined) payment.concession = concession;
      if (paymentMethod !== undefined) payment.paymentMethod = paymentMethod;
    }

    payment.amountPaid += Number(amountPaid);

    // Recompute status
    const calculation = calculateOutstanding(struct, payment);
    if (calculation.netOutstanding === 0) {
      payment.status = "PAID";
    } else {
      payment.status = "PARTIAL";
    }

    await payment.save();

    // Notify user of payment success
    try {
      const studentObj = await Student.findById(studentId);
      if (studentObj) {
        const notificationService = require("./notification.service");
        await notificationService.createNotification({
          recipientId: studentObj.user,
          title: `Fee Payment Received`,
          message: `Your payment of INR ${amountPaid} has been recorded successfully. Status: ${payment.status}.`,
          type: "ALERT"
        });
      }
    } catch (err) {
      // Ignore notification failures
    }

    ApiResponse.ok(res, payment, "Payment recorded successfully.");
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createFeeStructure,
  listFeeStructures,
  getOutstandingBalance,
  recordPayment
};

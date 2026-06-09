const mongoose = require("mongoose");

const gradebookSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      required: true,
      index: true
    },
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Course",
      required: true,
      index: true
    },
    academicTerm: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "AcademicTerm",
      required: true,
      index: true
    },
    midTermMarks: {
      type: Number,
      min: 0,
      max: 30,
      default: 0
    },
    assignmentMarks: {
      type: Number,
      min: 0,
      max: 20,
      default: 0
    },
    endTermMarks: {
      type: Number,
      min: 0,
      max: 50,
      default: 0
    },
    totalMarks: {
      type: Number,
      min: 0,
      max: 100,
      default: 0
    },
    grade: {
      type: String,
      enum: ["O", "A+", "A", "B+", "B", "C", "P", "F", "AB"],
      default: "F",
      index: true
    },
    gradePoints: {
      type: Number,
      min: 0,
      max: 10,
      default: 0
    },
    enteredBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    isDeleted: {
      type: Boolean,
      default: false,
      index: true
    }
  },
  {
    timestamps: true,
    versionKey: false,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
  }
);

// Compound index to guarantee uniqueness per student per course per academic term
gradebookSchema.index(
  { student: 1, course: 1, academicTerm: 1 },
  {
    unique: true,
    partialFilterExpression: { isDeleted: false }
  }
);

// Pre-save hook to calculate total marks, grade, and grade points
gradebookSchema.pre("save", function calculateGrades() {
  this.totalMarks = this.midTermMarks + this.assignmentMarks + this.endTermMarks;
  
  const total = this.totalMarks;
  if (total >= 90) {
    this.grade = "O";
    this.gradePoints = 10;
  } else if (total >= 80) {
    this.grade = "A+";
    this.gradePoints = 9;
  } else if (total >= 70) {
    this.grade = "A";
    this.gradePoints = 8;
  } else if (total >= 60) {
    this.grade = "B+";
    this.gradePoints = 7;
  } else if (total >= 50) {
    this.grade = "B";
    this.gradePoints = 6;
  } else if (total >= 40) {
    this.grade = "C";
    this.gradePoints = 5;
  } else if (total >= 35) {
    this.grade = "P";
    this.gradePoints = 4;
  } else {
    this.grade = "F";
    this.gradePoints = 0;
  }
});

module.exports = mongoose.model("Gradebook", gradebookSchema);

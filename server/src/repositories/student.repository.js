const Student = require("../models/Student.model");
const BaseRepository = require("./base.repository");

class StudentRepository extends BaseRepository {
  constructor() {
    super(Student);
  }

  findByRollNumber(rollNumber, options = {}) {
    return this.findOne({ rollNumber: String(rollNumber || "").trim().toUpperCase() }, options);
  }

  findByRegistrationNumber(registrationNumber, options = {}) {
    return this.findOne({ registrationNumber: String(registrationNumber || "").trim().toUpperCase() }, options);
  }

  findByUser(user, options = {}) {
    return this.findOne({ user }, options);
  }

  findByDepartment(department, options = {}) {
    return this.find({ department }, { sort: { rollNumber: 1 }, ...options });
  }
}

module.exports = new StudentRepository();
module.exports.StudentRepository = StudentRepository;

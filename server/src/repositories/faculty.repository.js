const Faculty = require("../models/Faculty.model");
const BaseRepository = require("./base.repository");

class FacultyRepository extends BaseRepository {
  constructor() {
    super(Faculty);
  }

  findByEmployeeId(employeeId, options = {}) {
    return this.findOne({ employeeId: String(employeeId || "").trim().toUpperCase() }, options);
  }

  findByUser(user, options = {}) {
    return this.findOne({ user }, options);
  }

  findByDepartment(department, options = {}) {
    return this.find({ department }, { sort: { employeeId: 1 }, ...options });
  }
}

module.exports = new FacultyRepository();
module.exports.FacultyRepository = FacultyRepository;

const AttendanceRecord = require("../models/AttendanceRecord.model");
const BaseRepository = require("./base.repository");

class AttendanceRepository extends BaseRepository {
  constructor() {
    super(AttendanceRecord);
  }

  findBySession(sessionId, options = {}) {
    return this.find(
      { attendanceSession: sessionId },
      { sort: { recordedAt: -1 }, ...options },
    );
  }

  search(term, options = {}) {
    const filter = term ? { $text: { $search: term } } : {};
    return this.paginate(filter, {
      sort: term ? { score: { $meta: "textScore" } } : { recordedAt: -1 },
      ...options,
    });
  }

  findBySessionAndStudent(sessionId, studentId, options = {}) {
    return this.findOne(
      { attendanceSession: sessionId, student: studentId },
      options,
    );
  }
}

module.exports = new AttendanceRepository();
module.exports.AttendanceRepository = AttendanceRepository;

const AttendanceSession = require("../models/AttendanceSession.model");
const BaseRepository = require("./base.repository");

class SessionRepository extends BaseRepository {
  constructor() {
    super(AttendanceSession);
  }

  findByAcademicTerm(academicTerm, options = {}) {
    return this.find(
      { academicTerm },
      { sort: { sessionDate: -1 }, ...options },
    );
  }

  findOpenSessions(options = {}) {
    return this.find(
      { status: "OPEN", isDeleted: false },
      { sort: { sessionDate: 1 }, ...options },
    );
  }

  search(term, options = {}) {
    const filter = term ? { $text: { $search: term } } : {};
    return this.paginate(filter, {
      sort: term ? { score: { $meta: "textScore" } } : { sessionDate: -1 },
      ...options,
    });
  }
}

module.exports = new SessionRepository();
module.exports.SessionRepository = SessionRepository;

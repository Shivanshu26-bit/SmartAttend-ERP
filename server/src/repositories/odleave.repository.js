const ODLeave = require("../models/ODLeave.model");
const BaseRepository = require("./base.repository");

class ODLeaveRepository extends BaseRepository {
  constructor() {
    super(ODLeave);
  }

  findByStudent(studentId, options = {}) {
    return this.find(
      { student: studentId, isDeleted: false },
      { sort: { createdAt: -1 }, ...options }
    );
  }

  findByCourse(courseId, options = {}) {
    return this.find(
      { course: courseId, isDeleted: false },
      { sort: { createdAt: -1 }, ...options }
    );
  }

  findPending(options = {}) {
    return this.find(
      { status: "PENDING", isDeleted: false },
      { sort: { createdAt: -1 }, ...options }
    );
  }

  search(filter = {}, options = {}) {
    const defaultSort = { createdAt: -1 };
    return this.paginate(
      { isDeleted: false, ...filter },
      { sort: defaultSort, ...options }
    );
  }
}

module.exports = new ODLeaveRepository();
module.exports.ODLeaveRepository = ODLeaveRepository;

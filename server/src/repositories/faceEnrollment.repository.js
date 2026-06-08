const FaceEnrollment = require("../models/FaceEnrollment.model");
const BaseRepository = require("./base.repository");

class FaceEnrollmentRepository extends BaseRepository {
  constructor() {
    super(FaceEnrollment);
  }

  findByStudent(studentId, options = {}) {
    return this.find(
      { student: studentId },
      { sort: { enrolledAt: -1 }, ...options },
    );
  }

  search(term, options = {}) {
    const filter = term
      ? {
          $text: {
            $search: term,
          },
        }
      : {};

    return this.paginate(filter, {
      sort: term ? { score: { $meta: "textScore" } } : { enrolledAt: -1 },
      ...options,
    });
  }
}

module.exports = new FaceEnrollmentRepository();
module.exports.FaceEnrollmentRepository = FaceEnrollmentRepository;

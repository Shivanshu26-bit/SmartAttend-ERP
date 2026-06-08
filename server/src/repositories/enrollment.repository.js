const Enrollment = require("../models/Enrollment.model");
const BaseRepository = require("./base.repository");

class EnrollmentRepository extends BaseRepository {
  constructor() {
    super(Enrollment);
  }

  findByStudent(student, options = {}) {
    return this.find({ student }, { sort: { enrolledAt: -1 }, ...options });
  }

  findByCourse(course, options = {}) {
    return this.find(
      { course },
      { sort: { section: 1, student: 1 }, ...options },
    );
  }

  findByAcademicTerm(academicTerm, options = {}) {
    return this.find(
      { academicTerm },
      { sort: { section: 1, student: 1 }, ...options },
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

module.exports = new EnrollmentRepository();
module.exports.EnrollmentRepository = EnrollmentRepository;

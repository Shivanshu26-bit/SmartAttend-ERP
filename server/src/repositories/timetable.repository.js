const Timetable = require("../models/Timetable.model");
const BaseRepository = require("./base.repository");

class TimetableRepository extends BaseRepository {
  constructor() {
    super(Timetable);
  }

  findByAcademicTerm(academicTerm, options = {}) {
    return this.find(
      { academicTerm },
      { sort: { dayOfWeek: 1, startTime: 1 }, ...options },
    );
  }

  findByTermSection(academicTerm, section, options = {}) {
    return this.find(
      { academicTerm, section },
      { sort: { dayOfWeek: 1, startTime: 1 }, ...options },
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
      sort: term
        ? { score: { $meta: "textScore" } }
        : { academicTerm: 1, section: 1, dayOfWeek: 1, startTime: 1 },
      ...options,
    });
  }
}

module.exports = new TimetableRepository();
module.exports.TimetableRepository = TimetableRepository;

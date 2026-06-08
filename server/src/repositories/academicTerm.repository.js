const AcademicTerm = require("../models/AcademicTerm.model");
const BaseRepository = require("./base.repository");

class AcademicTermRepository extends BaseRepository {
  constructor() {
    super(AcademicTerm);
  }

  findByCode(code, options = {}) {
    return this.findOne(
      {
        code: String(code || "")
          .trim()
          .toUpperCase(),
      },
      options,
    );
  }

  findCurrent(options = {}) {
    return this.findOne({ isCurrent: true }, options);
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
        : { academicYear: -1, sequence: 1 },
      ...options,
    });
  }
}

module.exports = new AcademicTermRepository();
module.exports.AcademicTermRepository = AcademicTermRepository;

const Course = require("../models/Course.model");
const BaseRepository = require("./base.repository");

class CourseRepository extends BaseRepository {
  constructor() {
    super(Course);
  }

  findByDepartmentAndCode(department, code, options = {}) {
    return this.findOne(
      {
        department,
        code: String(code || "").trim().toUpperCase()
      },
      options
    );
  }

  findByDepartment(department, options = {}) {
    return this.find({ department }, { sort: { code: 1 }, ...options });
  }

  search(term, options = {}) {
    const filter = term
      ? {
          $text: {
            $search: term
          }
        }
      : {};

    return this.paginate(filter, {
      sort: term ? { score: { $meta: "textScore" } } : { code: 1 },
      ...options
    });
  }
}

module.exports = new CourseRepository();
module.exports.CourseRepository = CourseRepository;

const Department = require("../models/Department.model");
const BaseRepository = require("./base.repository");

class DepartmentRepository extends BaseRepository {
  constructor() {
    super(Department);
  }

  findByCode(code, options = {}) {
    return this.findOne({ code: String(code || "").trim().toUpperCase() }, options);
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
      sort: term ? { score: { $meta: "textScore" } } : { name: 1 },
      ...options
    });
  }
}

module.exports = new DepartmentRepository();
module.exports.DepartmentRepository = DepartmentRepository;

const LivenessAttempt = require("../models/LivenessAttempt.model");
const BaseRepository = require("./base.repository");

class LivenessRepository extends BaseRepository {
  constructor() {
    super(LivenessAttempt);
  }

  findByOwner(ownerFilter, options = {}) {
    return this.find(ownerFilter, { sort: { createdAt: -1 }, ...options });
  }

  countByOwner(ownerFilter, options = {}) {
    return this.count(ownerFilter, options);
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
      sort: term ? { score: { $meta: "textScore" } } : { createdAt: -1 },
      ...options,
    });
  }
}

module.exports = new LivenessRepository();
module.exports.LivenessRepository = LivenessRepository;

const FaceProfile = require("../models/FaceProfile.model");
const BaseRepository = require("./base.repository");

class FaceProfileRepository extends BaseRepository {
  constructor() {
    super(FaceProfile);
  }

  findByOwner(ownerModel, ownerId, options = {}) {
    return this.find({ ownerModel, ownerId }, options);
  }

  findActiveByOwner(ownerModel, ownerId, options = {}) {
    return this.find({ ownerModel, ownerId, active: true }, options);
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

module.exports = new FaceProfileRepository();
module.exports.FaceProfileRepository = FaceProfileRepository;

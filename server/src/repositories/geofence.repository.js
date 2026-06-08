const Geofence = require("../models/Geofence.model");
const BaseRepository = require("./base.repository");

class GeofenceRepository extends BaseRepository {
  constructor() {
    super(Geofence);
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
      sort: term ? { score: { $meta: "textScore" } } : { name: 1 },
      ...options,
    });
  }
}

module.exports = new GeofenceRepository();
module.exports.GeofenceRepository = GeofenceRepository;

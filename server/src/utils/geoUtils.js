const toRadians = (degrees) => (degrees * Math.PI) / 180.0;

const validateCoordinates = (latitude, longitude) => {
  if (
    typeof latitude !== "number" ||
    Number.isNaN(latitude) ||
    latitude < -90 ||
    latitude > 90
  ) {
    throw new Error("Invalid latitude: must be a number between -90 and 90");
  }

  if (
    typeof longitude !== "number" ||
    Number.isNaN(longitude) ||
    longitude < -180 ||
    longitude > 180
  ) {
    throw new Error("Invalid longitude: must be a number between -180 and 180");
  }

  return {
    latitude,
    longitude,
  };
};

const haversineDistanceMeters = (from, to) => {
  const lat1 = toRadians(from.latitude);
  const lon1 = toRadians(from.longitude);
  const lat2 = toRadians(to.latitude);
  const lon2 = toRadians(to.longitude);

  const dLat = lat2 - lat1;
  const dLon = lon2 - lon1;

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const earthRadiusMeters = 6371000;

  return earthRadiusMeters * c;
};

const isInsideRadius = (origin, target, radiusMeters) => {
  const distance = haversineDistanceMeters(origin, target);
  return {
    distanceMeters: Math.round(distance),
    withinRadius: distance <= radiusMeters,
  };
};

module.exports = {
  validateCoordinates,
  haversineDistanceMeters,
  isInsideRadius,
};

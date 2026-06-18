const { randomUUID } = require("crypto");
const path = require("path");
const tf = require("@tensorflow/tfjs");
const faceapi = require("@vladmandic/face-api/dist/face-api.node-wasm.js");
const jpeg = require("jpeg-js");
const FaceProfileRepository = require("../repositories/faceProfile.repository");
const FaceEnrollmentRepository = require("../repositories/faceEnrollment.repository");
const gpsService = require("../services/gps.service");
const ApiError = require("../utils/ApiError");
const env = require("../config/env");
const {
  cosineSimilarity,
  validateDescriptor,
} = require("../utils/faceDescriptor");

const ATTENDANCE_MATCH_THRESHOLD = 0.82;

let modelsLoadedPromise = null;

const ensureModelsLoaded = () => {
  if (!modelsLoadedPromise) {
    modelsLoadedPromise = (async () => {
      await tf.ready();
      const modelsPath = path.resolve(__dirname, "../../../client/public/models");
      await faceapi.nets.ssdMobilenetv1.loadFromDisk(modelsPath);
      await faceapi.nets.faceLandmark68Net.loadFromDisk(modelsPath);
      await faceapi.nets.faceRecognitionNet.loadFromDisk(modelsPath);
    })();
  }
  return modelsLoadedPromise;
};

const generateDescriptorFromBase64 = async (base64Str) => {
  await ensureModelsLoaded();
  let tensor = null;
  try {
    const pureBase64 = base64Str.replace(/^data:image\/(png|jpeg|jpg);base64,/, "");
    const buffer = Buffer.from(pureBase64, "base64");
    const rawImageData = jpeg.decode(buffer, { formatAsRGBA: true });
    
    tensor = tf.tensor3d(
      rawImageData.data,
      [rawImageData.height, rawImageData.width, 4],
      "int32",
    );
    const rgbTensor = tensor.slice([0, 0, 0], [-1, -1, 3]);
    tensor.dispose();
    tensor = rgbTensor;

    const detection = await faceapi
      .detectSingleFace(tensor)
      .withFaceLandmarks()
      .withFaceDescriptor();

    if (!detection) {
      throw ApiError.badRequest("No face detected in the image.");
    }
    return Array.from(detection.descriptor);
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw ApiError.badRequest("Failed to process image: " + err.message);
  } finally {
    if (tensor) {
      tensor.dispose();
    }
  }
};

const normalizePaginationOptions = (query) => ({
  page: Number(query.page) || 1,
  limit: Math.min(Math.max(Number(query.limit) || 20, 1), 100),
  sort: query.sort || "createdAt",
  lean: true,
});

const listFaceProfiles = async (query) => {
  const filter = {};

  if (query.ownerModel) {
    filter.ownerModel = query.ownerModel;
  }

  if (query.ownerId) {
    filter.ownerId = query.ownerId;
  }

  if (query.active !== undefined) {
    filter.active = query.active === "true" || query.active === true;
  }

  const options = normalizePaginationOptions(query);

  if (query.search) {
    return FaceProfileRepository.search(query.search, options);
  }

  return FaceProfileRepository.paginate(filter, options);
};

const createFaceProfile = async (payload) => {
  validateDescriptor(
    payload.descriptor,
    env.attendance.faceDescriptorDimensions,
  );

  const normalized = {
    ownerModel: payload.ownerModel,
    ownerId: payload.ownerId,
    descriptor: payload.descriptor,
    images: payload.images || [],
    metadata: payload.metadata || {},
    active: payload.active !== false,
  };

  return FaceProfileRepository.create(normalized);
};

const getFaceProfileById = async (id) => {
  return FaceProfileRepository.requireById(id, { lean: true });
};

const createFaceEnrollment = async (payload, requestedBy) => {
  const enrollmentPayload = {
    student: payload.studentId,
    requestedBy: requestedBy || null,
    metadata: payload.metadata || {},
  };

  let profile = null;

  if (payload.profileId) {
    profile = await FaceProfileRepository.requireById(payload.profileId);
    if (
      profile.ownerModel !== "Student" ||
      profile.ownerId.toString() !== payload.studentId
    ) {
      throw ApiError.badRequest(
        "Face profile does not belong to the target student.",
      );
    }
  }

  if (!profile) {
    const existingProfile = await FaceProfileRepository.findOne({
      ownerModel: "Student",
      ownerId: payload.studentId,
      active: true,
    });
    if (existingProfile) {
      throw ApiError.badRequest(
        "A face profile is already registered for this student."
      );
    }

    let descriptor = payload.descriptor;
    if (!descriptor) {
      const img = payload.image || payload.imageBase64;
      if (img) {
        descriptor = await generateDescriptorFromBase64(img);
      } else if (payload.images && payload.images.length > 0) {
        descriptor = await generateDescriptorFromBase64(payload.images[0]);
      }
    }

    if (!descriptor) {
      throw ApiError.badRequest(
        "Descriptor or raw image is required when profileId is not provided.",
      );
    }

    profile = await createFaceProfile({
      ownerModel: "Student",
      ownerId: payload.studentId,
      descriptor: descriptor,
      images: payload.images,
      metadata: payload.metadata,
      active: true,
    });
  }

  const enrollment = await FaceEnrollmentRepository.create({
    student: payload.studentId,
    profile: profile._id,
    status: payload.autoEnroll ? "ENROLLED" : "PENDING",
    enrolledAt: payload.autoEnroll ? new Date() : null,
    attemptCount: 0,
    lastAttemptAt: null,
    metadata: payload.metadata || {},
  });

  return enrollment;
};

const getFaceEnrollmentById = async (id) => {
  return FaceEnrollmentRepository.requireById(id, { lean: true });
};

const findBestProfileMatch = async ({ descriptor, studentId, image, imageBase64 }) => {
  let activeDescriptor = descriptor;
  const img = image || imageBase64;
  if (!activeDescriptor && img) {
    activeDescriptor = await generateDescriptorFromBase64(img);
  }

  if (!activeDescriptor && studentId) {
    const profile = await FaceProfileRepository.findOne({
      ownerModel: "Student",
      ownerId: studentId,
      active: true,
    });
    if (profile) {
      activeDescriptor = profile.descriptor;
    }
  }

  if (!activeDescriptor) {
    throw ApiError.badRequest("Face descriptor or image is required.");
  }

  validateDescriptor(activeDescriptor, env.attendance.faceDescriptorDimensions);

  const filter = { active: true };
  if (studentId) {
    filter.ownerModel = "Student";
    filter.ownerId = studentId;
  }

  const profiles = await FaceProfileRepository.find(filter, { lean: true });
  if (!profiles.length) {
    throw ApiError.notFound("No face profile available for matching");
  }

  let bestMatch = null;

  for (const profile of profiles) {
    const score = cosineSimilarity(profile.descriptor, activeDescriptor);
    if (!bestMatch || score > bestMatch.score) {
      bestMatch = {
        score,
        profileId: profile._id,
        ownerModel: profile.ownerModel,
        ownerId: profile.ownerId,
        active: profile.active,
        descriptor: profile.descriptor,
      };
    }
  }

  return bestMatch;
};

const matchFaceDescriptor = async ({ descriptor, studentId, image, imageBase64 }) => {
  const bestMatch = await findBestProfileMatch({ descriptor, studentId, image, imageBase64 });
  return {
    bestMatch,
    isMatch: bestMatch.score >= env.attendance.faceMatchThreshold,
    threshold: env.attendance.faceMatchThreshold,
    descriptor: bestMatch.descriptor,
  };
};

const validateAttendance = async (payload) => {
  const faceMatch = await findBestProfileMatch({
    descriptor: payload.descriptor,
    studentId: payload.studentId,
    image: payload.image,
    imageBase64: payload.imageBase64,
  });

  if (faceMatch.score < ATTENDANCE_MATCH_THRESHOLD) {
    throw ApiError.badRequest(
      "Face match confidence below configured attendance threshold.",
      {
        score: faceMatch.score,
        threshold: ATTENDANCE_MATCH_THRESHOLD,
      },
    );
  }

  const gpsResult = await gpsService.verifyStudentLocation({
    studentId: payload.studentId,
    latitude: payload.latitude,
    longitude: payload.longitude,
    geofenceId: payload.geofenceId,
    timetableId: payload.timetableId,
    facultyId: payload.facultyId,
  });

  return {
    valid: true,
    faceMatch: {
      score: faceMatch.score,
      profileId: faceMatch.profileId,
      threshold: ATTENDANCE_MATCH_THRESHOLD,
    },
    gpsResult,
  };
};

module.exports = {
  listFaceProfiles,
  createFaceProfile,
  getFaceProfileById,
  createFaceEnrollment,
  getFaceEnrollmentById,
  matchFaceDescriptor,
  validateAttendance,
  generateDescriptorFromBase64,
};


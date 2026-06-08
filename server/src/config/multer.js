const multer = require("multer");
const env = require("./env");
const ApiError = require("../utils/ApiError");

const storage = multer.memoryStorage();

const buildFileFilter = (allowedMimeTypes) => (req, file, callback) => {
  if (allowedMimeTypes.includes(file.mimetype)) {
    callback(null, true);
    return;
  }

  callback(ApiError.badRequest("Unsupported file type", {
    fieldName: file.fieldname,
    originalName: file.originalname,
    mimeType: file.mimetype,
    allowedMimeTypes
  }));
};

const createUpload = ({ allowedMimeTypes, maxFileSizeBytes = env.upload.maxFileSizeBytes } = {}) =>
  multer({
    storage,
    limits: {
      fileSize: maxFileSizeBytes,
      files: 10,
      fields: 50,
      parts: 60
    },
    fileFilter: buildFileFilter(allowedMimeTypes || [
      ...env.upload.allowedImageMimeTypes,
      ...env.upload.allowedDocumentMimeTypes
    ])
  });

const imageUpload = createUpload({
  allowedMimeTypes: env.upload.allowedImageMimeTypes
});

const documentUpload = createUpload({
  allowedMimeTypes: env.upload.allowedDocumentMimeTypes
});

const faceImageUpload = createUpload({
  allowedMimeTypes: env.upload.allowedImageMimeTypes,
  maxFileSizeBytes: Math.min(env.upload.maxFileSizeBytes, 5 * 1024 * 1024)
});

module.exports = {
  createUpload,
  upload: createUpload(),
  imageUpload,
  documentUpload,
  faceImageUpload
};

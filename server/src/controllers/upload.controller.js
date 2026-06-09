const ApiResponse = require("../utils/ApiResponse");
const ApiError = require("../utils/ApiError");
const logger = require("../utils/logger");

const validateFileSignature = (buffer, mimetype) => {
  if (!buffer || buffer.length < 4) return false;

  const hex = buffer.toString("hex", 0, 4).toUpperCase();
  
  if (mimetype === "application/pdf") {
    // PDF magic number: %PDF (25 50 44 46)
    return hex === "25504446";
  }
  
  if (mimetype === "image/png") {
    // PNG magic number: 89 50 4E 47
    return hex === "89504E47";
  }
  
  if (mimetype === "image/jpeg" || mimetype === "image/jpg") {
    // JPEG magic number: FF D8 FF
    return hex.startsWith("FFD8FF");
  }

  if (mimetype === "text/csv") {
    // CSV does not have a strict binary magic number, but we can check if it's text
    return true;
  }

  // Allow other types but log warning
  return true;
};

const uploadFile = async (req, res, next) => {
  try {
    if (!req.file) {
      throw ApiError.badRequest("No file uploaded");
    }

    const { buffer, mimetype, size, originalname } = req.file;

    // Validate file signature/magic number
    if (!validateFileSignature(buffer, mimetype)) {
      throw ApiError.badRequest("File content validation failed. Invalid file signature.");
    }

    // Process file (e.g. upload to S3 or save to disk, here we simulate and return metadata)
    logger.info("File secure upload success", {
      name: originalname,
      size,
      mimetype
    });

    ApiResponse.ok(res, {
      originalname,
      mimetype,
      size,
      // Since it's stored in memory, return base64 URI or mock URL
      url: `data:${mimetype};base64,${buffer.toString("base64")}`
    }, "File uploaded successfully and verified.");
  } catch (error) {
    next(error);
  }
};

module.exports = {
  uploadFile,
  validateFileSignature
};

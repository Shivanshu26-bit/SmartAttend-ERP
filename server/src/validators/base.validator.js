const Joi = require("joi");
const mongoose = require("mongoose");
const ApiError = require("../utils/ApiError");

const objectId = Joi.string()
  .trim()
  .allow("", null)
  .custom((value, helper) => {
    if (value === "" || value === null) {
      return value;
    }
    if (!mongoose.isValidObjectId(value)) {
      return helper.error("any.invalid");
    }
    return value;
  }, "ObjectId validation");

const buildValidationHandler = (schema, source) => (req, res, next) => {
  const { value, error } = schema.validate(req[source], {
    abortEarly: false,
    stripUnknown: true,
    convert: true,
  });

  if (error) {
    next(
      ApiError.validation(
        "Request validation failed",
        error.details.map((detail) => ({
          field: detail.path.join("."),
          message: detail.message,
        })),
      ),
    );
    return;
  }

  req[source] = value;
  next();
};

const validateBody = (schema) => buildValidationHandler(schema, "body");
const validateParams = (schema) => buildValidationHandler(schema, "params");
const validateQuery = (schema) => buildValidationHandler(schema, "query");

module.exports = {
  objectId,
  validateBody,
  validateParams,
  validateQuery,
};

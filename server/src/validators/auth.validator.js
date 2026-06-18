const Joi = require("joi");
const ApiError = require("../utils/ApiError");
const { ROLE_VALUES } = require("../config/roles");

const passwordSchema = Joi.string()
  .min(10)
  .max(128)
  .pattern(/[a-z]/, "lowercase character")
  .pattern(/[A-Z]/, "uppercase character")
  .pattern(/[0-9]/, "number")
  .pattern(/[^A-Za-z0-9]/, "special character")
  .required();

const deviceMetadataSchema = {
  deviceId: Joi.string().trim().max(128),
  deviceFingerprint: Joi.string().trim().max(512),
  deviceName: Joi.string().trim().max(120),
  deviceType: Joi.string().valid("MOBILE", "TABLET", "DESKTOP", "UNKNOWN"),
  platform: Joi.string().trim().max(120),
  browser: Joi.string().trim().max(120),
  os: Joi.string().trim().max(120)
};

const loginSchema = Joi.object({
  email: Joi.string().trim().lowercase().email().max(254).required(),
  password: Joi.string().min(1).max(128).required(),
  ...deviceMetadataSchema
});

const refreshTokenSchema = Joi.object({
  refreshToken: Joi.string().trim().min(40).required()
});

const logoutSchema = Joi.object({
  refreshToken: Joi.string().trim().min(40),
  revokeAll: Joi.boolean().default(false)
}).or("refreshToken", "revokeAll");

const passwordResetRequestSchema = Joi.object({
  email: Joi.string().trim().lowercase().email().max(254).required()
});

const passwordResetConfirmSchema = Joi.object({
  token: Joi.string().trim().min(40).required(),
  password: passwordSchema,
  confirmPassword: Joi.valid(Joi.ref("password")).required().messages({
    "any.only": "confirmPassword must match password"
  })
});

const requireRoleSchema = Joi.object({
  role: Joi.string().valid(...ROLE_VALUES).required()
});

const validateBody = (schema) => (req, res, next) => {
  const { value, error } = schema.validate(req.body, {
    abortEarly: false,
    stripUnknown: true,
    convert: true
  });

  if (error) {
    next(
      ApiError.validation(
        "Request validation failed",
        error.details.map((detail) => ({
          field: detail.path.join("."),
          message: detail.message
        }))
      )
    );
    return;
  }

  req.body = value;
  next();
};

const googleLoginSchema = Joi.object({
  idToken: Joi.string().trim().required(),
  ...deviceMetadataSchema
});

const registerSchema = Joi.object({
  email: Joi.string().trim().lowercase().email().max(254).required(),
  password: passwordSchema,
  firstName: Joi.string().trim().min(1).max(80).required(),
  lastName: Joi.string().trim().min(1).max(80).required(),
  rollNumber: Joi.string().trim().uppercase().pattern(/^[A-Z0-9-]+$/).max(40).required(),
  phone: Joi.string().trim().max(20).optional().allow(""),
  ...deviceMetadataSchema
});

module.exports = {
  passwordSchema,
  loginSchema,
  refreshTokenSchema,
  logoutSchema,
  passwordResetRequestSchema,
  passwordResetConfirmSchema,
  requireRoleSchema,
  validateLogin: validateBody(loginSchema),
  validateRefreshToken: validateBody(refreshTokenSchema),
  validateLogout: validateBody(logoutSchema),
  validatePasswordResetRequest: validateBody(passwordResetRequestSchema),
  validatePasswordResetConfirm: validateBody(passwordResetConfirmSchema),
  validateGoogleLogin: validateBody(googleLoginSchema),
  validateRegister: validateBody(registerSchema)
};

const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const env = require("./env");
const ApiError = require("../utils/ApiError");

const TOKEN_USE = Object.freeze({
  ACCESS: "access",
  REFRESH: "refresh",
  PASSWORD_RESET: "password_reset",
  EMAIL_VERIFICATION: "email_verification"
});

const baseOptions = {
  issuer: env.jwt.issuer,
  audience: env.jwt.audience
};

const signToken = ({ payload, secret, expiresIn, tokenUse, subject, jwtid }) =>
  jwt.sign(
    {
      ...payload,
      tokenUse
    },
    secret,
    {
      ...baseOptions,
      expiresIn,
      subject: subject ? String(subject) : undefined,
      jwtid: jwtid || crypto.randomUUID()
    }
  );

const verifyToken = ({ token, secret, tokenUse }) => {
  try {
    const decoded = jwt.verify(token, secret, baseOptions);

    if (tokenUse && decoded.tokenUse !== tokenUse) {
      throw ApiError.unauthorized("Invalid token purpose");
    }

    return decoded;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }

    if (error.name === "TokenExpiredError") {
      throw ApiError.unauthorized("Token has expired", { expiredAt: error.expiredAt });
    }

    throw ApiError.unauthorized("Invalid token");
  }
};

const signAccessToken = (user) =>
  signToken({
    payload: {
      userId: String(user.id || user._id),
      role: user.role,
      permissions: user.permissions || []
    },
    subject: user.id || user._id,
    secret: env.jwt.accessSecret,
    expiresIn: env.jwt.accessExpiresIn,
    tokenUse: TOKEN_USE.ACCESS
  });

const signRefreshToken = (user, sessionId) =>
  signToken({
    payload: {
      userId: String(user.id || user._id),
      sessionId
    },
    subject: user.id || user._id,
    secret: env.jwt.refreshSecret,
    expiresIn: env.jwt.refreshExpiresIn,
    tokenUse: TOKEN_USE.REFRESH
  });

const signPasswordResetToken = (user, resetId) =>
  signToken({
    payload: {
      userId: String(user.id || user._id),
      resetId
    },
    subject: user.id || user._id,
    secret: env.jwt.passwordResetSecret,
    expiresIn: env.jwt.passwordResetExpiresIn,
    tokenUse: TOKEN_USE.PASSWORD_RESET
  });

const signEmailVerificationToken = (user, verificationId) =>
  signToken({
    payload: {
      userId: String(user.id || user._id),
      verificationId,
      email: user.email
    },
    subject: user.id || user._id,
    secret: env.jwt.emailVerificationSecret,
    expiresIn: env.jwt.emailVerificationExpiresIn,
    tokenUse: TOKEN_USE.EMAIL_VERIFICATION
  });

module.exports = {
  TOKEN_USE,
  signAccessToken,
  signRefreshToken,
  signPasswordResetToken,
  signEmailVerificationToken,
  verifyAccessToken: (token) =>
    verifyToken({
      token,
      secret: env.jwt.accessSecret,
      tokenUse: TOKEN_USE.ACCESS
    }),
  verifyRefreshToken: (token) =>
    verifyToken({
      token,
      secret: env.jwt.refreshSecret,
      tokenUse: TOKEN_USE.REFRESH
    }),
  verifyPasswordResetToken: (token) =>
    verifyToken({
      token,
      secret: env.jwt.passwordResetSecret,
      tokenUse: TOKEN_USE.PASSWORD_RESET
    }),
  verifyEmailVerificationToken: (token) =>
    verifyToken({
      token,
      secret: env.jwt.emailVerificationSecret,
      tokenUse: TOKEN_USE.EMAIL_VERIFICATION
    })
};

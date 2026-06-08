const User = require("../models/User.model");
const BaseRepository = require("./base.repository");

class UserRepository extends BaseRepository {
  constructor() {
    super(User);
  }

  findByEmail(email, options = {}) {
    return this.findOne(
      {
        email: User.normalizeEmail(email)
      },
      options
    );
  }

  findByUniversityId(universityId, options = {}) {
    return this.findOne(
      {
        universityId: String(universityId || "").trim().toUpperCase()
      },
      options
    );
  }

  findWithPasswordByEmail(email, options = {}) {
    return this.findByEmail(email, {
      ...options,
      projection: `${options.projection || ""} +passwordHash +mfaSecret`.trim()
    });
  }

  findActiveByRole(role, options = {}) {
    return this.find(
      {
        role,
        status: User.statuses.ACTIVE
      },
      options
    );
  }

  markLoginSuccess(userId, { ipAddress } = {}, options = {}) {
    return this.updateById(
      userId,
      {
        $set: {
          lastLoginAt: new Date(),
          lastLoginIp: ipAddress,
          failedLoginCount: 0
        },
        $unset: {
          lockUntil: ""
        }
      },
      options
    );
  }

  incrementFailedLogin(userId, { lockUntil } = {}, options = {}) {
    const update = {
      $inc: {
        failedLoginCount: 1
      }
    };

    if (lockUntil) {
      update.$set = { lockUntil };
    }

    return this.updateById(userId, update, options);
  }
}

module.exports = new UserRepository();
module.exports.UserRepository = UserRepository;

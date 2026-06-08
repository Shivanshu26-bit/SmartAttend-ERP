const express = require("express");
const { authenticate } = require("../middleware/auth.middleware");
const { requireAdmin } = require("../middleware/role.middleware");
const AuditLog = require("../models/AuditLog.model");
const ApiResponse = require("../utils/ApiResponse");

const router = express.Router();

router.use(authenticate);
router.use(requireAdmin);

router.get("/", async (req, res, next) => {
  try {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const filter = {};
    if (req.query.action) {
      filter.action = req.query.action;
    }
    if (req.query.status) {
      filter.status = req.query.status;
    }
    if (req.query.actorEmail) {
      filter.actorEmail = { $regex: req.query.actorEmail, $options: "i" };
    }
    if (req.query.entityType) {
      filter.entityType = req.query.entityType;
    }

    const items = await AuditLog.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate("actor", "firstName lastName email");

    const total = await AuditLog.countDocuments(filter);

    ApiResponse.paginated(
      res,
      items,
      {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
      "Audit logs retrieved successfully."
    );
  } catch (error) {
    next(error);
  }
});

module.exports = router;

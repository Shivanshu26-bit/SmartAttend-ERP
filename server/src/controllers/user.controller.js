const User = require("../models/User.model");
const ApiResponse = require("../utils/ApiResponse");
const ApiError = require("../utils/ApiError");

const listUsers = async (req, res, next) => {
  try {
    const filter = { isDeleted: { $ne: true } };
    if (req.query.role) {
      filter.role = req.query.role;
    }
    if (req.query.search) {
      filter.$or = [
        { email: new RegExp(req.query.search, "i") },
        { firstName: new RegExp(req.query.search, "i") },
        { lastName: new RegExp(req.query.search, "i") },
      ];
    }
    const users = await User.find(filter).lean();
    ApiResponse.ok(res, users, "Users loaded successfully");
  } catch (error) {
    next(error);
  }
};

const createUser = async (req, res, next) => {
  try {
    const { email, password, role, firstName, lastName, phone, department } = req.body;

    if (!password) {
      throw ApiError.badRequest("Password is required");
    }

    const existing = await User.findOne({ email: User.normalizeEmail(email), isDeleted: false });
    if (existing) {
      throw ApiError.badRequest("Email already exists");
    }

    const user = await User.create({
      email,
      passwordHash: password,
      role,
      firstName,
      lastName,
      phone,
      department,
      status: "ACTIVE",
    });

    ApiResponse.created(res, user, "User created successfully");
  } catch (error) {
    next(error);
  }
};

const getUserById = async (req, res, next) => {
  try {
    const user = await User.findOne({ _id: req.params.id, isDeleted: false }).lean();
    if (!user) {
      throw ApiError.notFound("User not found");
    }
    ApiResponse.ok(res, user, "User loaded successfully");
  } catch (error) {
    next(error);
  }
};

const updateUser = async (req, res, next) => {
  try {
    const { password, ...rest } = req.body;
    const updateData = { ...rest };
    if (password) {
      updateData.passwordHash = password;
    }

    const user = await User.findOne({ _id: req.params.id, isDeleted: false });
    if (!user) {
      throw ApiError.notFound("User not found");
    }
    Object.assign(user, updateData);
    await user.save({ validateBeforeSave: true });
    ApiResponse.ok(res, user, "User updated successfully");
  } catch (error) {
    next(error);
  }
};

const deleteUser = async (req, res, next) => {
  try {
    const user = await User.findOne({ _id: req.params.id, isDeleted: false });
    if (!user) {
      throw ApiError.notFound("User not found");
    }
    await user.softDelete({ deletedBy: req.user?._id, reason: "Deleted by administrator" });
    ApiResponse.noContent(res);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  listUsers,
  createUser,
  getUserById,
  updateUser,
  deleteUser,
};

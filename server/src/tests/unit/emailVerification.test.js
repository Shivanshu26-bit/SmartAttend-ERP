const env = require("../../config/env");

jest.mock("mongoose", () => {
  const mockSchemaInstance = {
    index: jest.fn(),
    pre: jest.fn(),
    plugin: jest.fn(),
    virtual: jest.fn().mockReturnValue({
      get: jest.fn().mockReturnThis(),
      set: jest.fn().mockReturnThis(),
    }),
    methods: {},
    statics: {},
    query: {},
  };

  const mockSchema = function() {
    return mockSchemaInstance;
  };
  mockSchema.Types = {
    ObjectId: "ObjectId",
    Mixed: "Mixed",
  };

  const mockMongoose = {
    Schema: mockSchema,
    model: jest.fn().mockReturnValue({
      findOne: jest.fn(),
      create: jest.fn(),
      updateMany: jest.fn(),
      hashToken: jest.fn().mockReturnValue("mocked-hash"),
    }),
    connect: jest.fn().mockResolvedValue({}),
  };
  return mockMongoose;
});

jest.mock("../../models/EmailVerificationToken.model", () => ({
  findOne: jest.fn(),
  create: jest.fn(),
  updateMany: jest.fn(),
  hashToken: jest.fn().mockReturnValue("mocked-hash"),
}));

jest.mock("../../models/User.model", () => ({
  findOne: jest.fn(),
  normalizeEmail: jest.fn().mockImplementation((e) => e.toLowerCase()),
}));

const authService = require("../../services/auth.service");
const EmailVerificationToken = require("../../models/EmailVerificationToken.model");
const User = require("../../models/User.model");

describe("Email Verification Service Flow", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("requestEmailVerification", () => {
    it("should successfully request email verification", async () => {
      User.findOne.mockResolvedValue({
        _id: "65b8f9e2b0c3d9a0d8e70002",
        emailVerifiedAt: null
      });
      EmailVerificationToken.create.mockResolvedValue({});
      EmailVerificationToken.updateMany.mockResolvedValue({ modifiedCount: 0 });

      const result = await authService.requestEmailVerification({
        email: "student1@smartattend.edu"
      });

      expect(result.accepted).toBe(true);
      expect(EmailVerificationToken.create).toHaveBeenCalled();
    });
  });

  describe("confirmEmailVerification", () => {
    it("should verify email when valid token is provided", async () => {
      const mockToken = {
        user: "65b8f9e2b0c3d9a0d8e70002",
        isActive: true,
        save: jest.fn().mockResolvedValue({})
      };
      EmailVerificationToken.findOne.mockResolvedValue(mockToken);

      const mockUser = {
        _id: "65b8f9e2b0c3d9a0d8e70002",
        emailVerifiedAt: null,
        save: jest.fn().mockResolvedValue({})
      };
      User.findOne.mockResolvedValue(mockUser);

      const result = await authService.confirmEmailVerification({
        token: "mocked-token"
      });

      expect(result.verified).toBe(true);
      expect(mockUser.emailVerifiedAt).toBeInstanceOf(Date);
      expect(mockToken.usedAt).toBeInstanceOf(Date);
    });
  });
});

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
      deleteMany: jest.fn(),
      hashToken: jest.fn().mockReturnValue("mocked-hash"),
    }),
    startSession: jest.fn().mockReturnValue({
      withTransaction: jest.fn().mockImplementation((fn) => fn()),
      endSession: jest.fn(),
    }),
    connect: jest.fn().mockResolvedValue({}),
  };
  return mockMongoose;
});

jest.mock("../../models/Invitation.model", () => ({
  findOne: jest.fn(),
  create: jest.fn(),
  deleteMany: jest.fn(),
  hashToken: jest.fn().mockReturnValue("mocked-hash"),
}));

jest.mock("../../models/User.model", () => ({
  findOne: jest.fn(),
  create: jest.fn(),
}));

jest.mock("../../models/Faculty.model", () => ({
  create: jest.fn(),
}));

jest.mock("../../services/auth.service", () => ({
  login: jest.fn().mockResolvedValue({
    accessToken: "mocked-access",
    refreshToken: "mocked-refresh",
    user: { email: "invited@smartattend.edu", role: "FACULTY" }
  }),
}));

const invitationService = require("../../services/invitation.service");
const Invitation = require("../../models/Invitation.model");
const User = require("../../models/User.model");
const Faculty = require("../../models/Faculty.model");
const authService = require("../../services/auth.service");

describe("Invitation Service", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("createInvitation", () => {
    it("should successfully create a new invitation", async () => {
      User.findOne.mockResolvedValue(null);
      Invitation.deleteMany.mockResolvedValue({ deletedCount: 0 });
      Invitation.create.mockResolvedValue({
        email: "invited@smartattend.edu",
        role: "FACULTY",
        tokenHash: "mocked-hash",
        status: "PENDING"
      });

      const result = await invitationService.createInvitation({
        email: "invited@smartattend.edu",
        role: "FACULTY",
        metadata: { department: "65b8f9e2b0c3d9a0d8e70003" },
        invitedByUserId: "65b8f9e2b0c3d9a0d8e70001"
      });

      expect(result.inviteUrl).toContain("/invite/accept?token=");
      expect(Invitation.create).toHaveBeenCalled();
    });

    it("should reject when user email already exists", async () => {
      User.findOne.mockResolvedValue({ _id: "65b8f9e2b0c3d9a0d8e70002" });

      await expect(
        invitationService.createInvitation({
          email: "existing@smartattend.edu",
          role: "FACULTY",
          invitedByUserId: "65b8f9e2b0c3d9a0d8e70001"
        })
      ).rejects.toThrow("A user with this email address already exists.");
    });
  });

  describe("verifyInvitation", () => {
    it("should return invitation record for valid pending token", async () => {
      const mockInvite = {
        email: "invited@smartattend.edu",
        status: "PENDING",
        isExpired: false
      };
      Invitation.findOne.mockReturnValue({
        populate: jest.fn().mockResolvedValue(mockInvite)
      });

      const result = await invitationService.verifyInvitation("mocked-token");
      expect(result).toEqual(mockInvite);
    });

    it("should throw error if invitation is expired or not found", async () => {
      Invitation.findOne.mockReturnValue({
        populate: jest.fn().mockResolvedValue(null)
      });

      await expect(
        invitationService.verifyInvitation("invalid-token")
      ).rejects.toThrow("The invitation link is invalid or has expired.");
    });
  });
});

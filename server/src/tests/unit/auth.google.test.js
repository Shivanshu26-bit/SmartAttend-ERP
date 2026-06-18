jest.mock('mongoose', () => {
  const mockSchemaInstance = {
    index: jest.fn(),
    pre: jest.fn(),
    plugin: jest.fn(),
    virtual: jest.fn().mockReturnThis(),
    get: jest.fn().mockReturnThis(),
    set: jest.fn().mockReturnThis(),
    methods: {},
    statics: {},
    query: {},
  };
  const mockSchema = function() { return mockSchemaInstance; };
  mockSchema.Types = {
    ObjectId: 'ObjectId',
    Mixed: 'Mixed',
  };

  const mockModel = {
    statuses: { ACTIVE: 'ACTIVE' },
    outcomes: { SUCCESS: "SUCCESS", FAILURE: "FAILURE" },
    findOne: jest.fn().mockReturnThis(),
    select: jest.fn().mockReturnThis(),
    populate: jest.fn().mockReturnThis(),
    create: jest.fn().mockResolvedValue([{ sessionId: 'mock-session-id' }]),
    updateOne: jest.fn(),
    findOneAndUpdate: jest.fn().mockResolvedValue({ _id: "mock-device-id" }),
    normalizeEmail: jest.fn().mockImplementation(x => x),
    hashFingerprint: jest.fn().mockReturnValue("mock-fingerprint-hash"),
    hashToken: jest.fn().mockReturnValue("mock-token-hash"),
    types: { UNKNOWN: "UNKNOWN" },
  };

  return {
    Schema: mockSchema,
    model: jest.fn().mockReturnValue(mockModel),
    connect: jest.fn().mockResolvedValue({}),
    connection: { on: jest.fn(), once: jest.fn(), readyState: 1 },
    startSession: jest.fn().mockReturnValue({
      withTransaction: jest.fn().mockImplementation((fn) => fn()),
      endSession: jest.fn(),
    }),
  };
});

const authService = require('../../services/auth.service');
const User = require('../../models/User.model');
const ApiError = require('../../utils/ApiError');
describe('Google Authentication Service', () => {
  const context = {
    requestId: 'test-req',
    ipAddress: '127.0.0.1',
    userAgent: 'test-agent',
  };

  beforeEach(() => {
    jest.clearAllMocks();
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        email: 'google-user@smartattend.edu',
        sub: 'google-sub-id',
        picture: 'http://avatar.com/pic.png',
        aud: ''
      })
    });
  });

  it('should authenticate an existing Google user by googleId', async () => {
    const mockUser = {
      _id: '65b8f9e2b0c3d9a0d8e70001',
      email: 'google-user@smartattend.edu',
      googleId: 'google-sub-id',
      role: 'STUDENT',
      status: 'ACTIVE',
      save: jest.fn().mockResolvedValue(true),
    };

    User.findOne.mockReturnValue({
      select: jest.fn().mockReturnThis(),
      populate: jest.fn().mockReturnThis(),
      exec: jest.fn().mockResolvedValue(mockUser),
      // support chaining directly:
      then: jest.fn().mockImplementation((resolve) => resolve(mockUser)),
    });

    const result = await authService.loginWithGoogle({
      idToken: 'mock-google-token-student-google-user@smartattend.edu',
      context,
    });

    expect(result).toBeDefined();
    expect(result.user.email).toBe('google-user@smartattend.edu');
  });
});

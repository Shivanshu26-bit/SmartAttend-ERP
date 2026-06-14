const env = require('../../config/env');

jest.mock('mongoose', () => {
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
    ObjectId: 'ObjectId',
    Mixed: 'Mixed',
  };
  
  const mockMongoose = {
    Schema: mockSchema,
    model: jest.fn().mockReturnValue({
      statuses: { OPEN: 'OPEN', CLOSED: 'CLOSED', PRESENT: 'PRESENT', ABSENT: 'ABSENT', ENROLLED: 'ENROLLED', PASS: 'PASS', ACTIVE: 'ACTIVE' },
      statusesMap: { OPEN: 'OPEN', CLOSED: 'CLOSED', PRESENT: 'PRESENT', ABSENT: 'ABSENT', ENROLLED: 'ENROLLED', PASS: 'PASS', ACTIVE: 'ACTIVE' },
      findById: jest.fn().mockReturnValue({
        populate: jest.fn().mockResolvedValue({
          _id: '65b8f9e2b0c3d9a0d8e70002',
          user: { firstName: 'Priya', lastName: 'Gupta', emailVerifiedAt: new Date() }
        })
      }),
      create: jest.fn().mockResolvedValue({}),
    }),
    connect: jest.fn().mockResolvedValue({}),
    connection: {
      on: jest.fn(),
      once: jest.fn(),
      readyState: 1,
    },
  };
  return mockMongoose;
});

jest.mock('../../repositories/attendance.repository', () => ({
  insertMany: jest.fn(),
}));
jest.mock('../../repositories/session.repository', () => ({
  requireById: jest.fn(),
}));
jest.mock('../../repositories/enrollment.repository', () => ({
  requireById: jest.fn(),
  findOne: jest.fn(),
}));
jest.mock('../../repositories/liveness.repository', () => ({
  requireById: jest.fn(),
}));
jest.mock('../../services/faceRecognition.service', () => ({
  matchFaceDescriptor: jest.fn(),
}));
jest.mock('../../services/gps.service', () => ({
  verifyStudentLocation: jest.fn(),
}));
jest.mock('../../models/Student.model', () => ({
  findById: jest.fn().mockReturnValue({
    populate: jest.fn().mockResolvedValue({
      _id: '65b8f9e2b0c3d9a0d8e70002',
      user: { firstName: 'Priya', lastName: 'Gupta', emailVerifiedAt: new Date() }
    })
  })
}));
jest.mock('../../models/ProxyAttempt.model', () => ({
  create: jest.fn().mockResolvedValue({})
}));

const AttendanceRepository = require('../../repositories/attendance.repository');
const SessionRepository = require('../../repositories/session.repository');
const EnrollmentRepository = require('../../repositories/enrollment.repository');
const LivenessRepository = require('../../repositories/liveness.repository');
const faceRecognitionService = require('../../services/faceRecognition.service');
const gpsService = require('../../services/gps.service');
const attendanceService = require('../../services/attendance.service');
const ApiError = require('../../utils/ApiError');

const descriptorLength = env.attendance.faceDescriptorDimensions || 128;
const verificationPayload = {
  descriptor: Array(descriptorLength).fill(0.1),
  latitude: 12.9716,
  longitude: 77.5946,
  facultyId: '65b8f9e2b0c3d9a0d8e70007',
  livenessAttemptId: '65b8f9e2b0c3d9a0d8e70006',
};

const openSession = {
  _id: '65b8f9e2b0c3d9a0d8e70001',
  status: 'OPEN',
  course: '65b8f9e2b0c3d9a0d8e70003',
  academicTerm: '65b8f9e2b0c3d9a0d8e70004',
  section: 'A',
};

const enrollment = {
  _id: '65b8f9e2b0c3d9a0d8e70005',
  student: '65b8f9e2b0c3d9a0d8e70002',
  course: '65b8f9e2b0c3d9a0d8e70003',
  academicTerm: '65b8f9e2b0c3d9a0d8e70004',
  section: 'A',
  status: 'ENROLLED',
};

const livenessAttempt = {
  _id: '65b8f9e2b0c3d9a0d8e70006',
  student: '65b8f9e2b0c3d9a0d8e70002',
  attendanceSession: '65b8f9e2b0c3d9a0d8e70001',
  status: 'PASS',
  score: 0.95,
  challengeType: 'BLINK',
  challengeValue: 'Please blink twice',
};

beforeEach(() => {
  jest.clearAllMocks();
});

describe('Attendance Service - verification pipeline', () => {
  it('should create attendance when all verification checks pass', async () => {
    SessionRepository.requireById.mockResolvedValue(openSession);
    EnrollmentRepository.findOne.mockResolvedValue(enrollment);
    faceRecognitionService.matchFaceDescriptor.mockResolvedValue({
      bestMatch: { score: 0.83, profileId: '65b8f9e2b0c3d9a0d8e70009' },
      isMatch: true,
      threshold: env.attendance.faceMatchThreshold,
    });
    gpsService.verifyStudentLocation.mockResolvedValue({
      withinRadius: true,
      distanceMeters: 20,
      geofenceId: '65b8f9e2b0c3d9a0d8e70008',
      type: 'FACULTY_LOCATION',
    });
    LivenessRepository.requireById.mockResolvedValue(livenessAttempt);
    AttendanceRepository.insertMany.mockResolvedValue([{ _id: '65b8f9e2b0c3d9a0d8e7000b' }]);

    const records = await attendanceService.createAttendanceRecords(
      openSession._id,
      [
        {
          student: '65b8f9e2b0c3d9a0d8e70002',
          verification: verificationPayload,
        },
      ],
      '65b8f9e2b0c3d9a0d8e7000a',
    );

    expect(records).toEqual([{ _id: '65b8f9e2b0c3d9a0d8e7000b' }]);
    expect(AttendanceRepository.insertMany).toHaveBeenCalledWith(
      expect.arrayContaining([
        expect.objectContaining({
          attendanceSession: openSession._id,
          student: '65b8f9e2b0c3d9a0d8e70002',
          status: 'PRESENT',
          recordedBy: '65b8f9e2b0c3d9a0d8e7000a',
          metadata: expect.objectContaining({
            verificationResult: expect.objectContaining({
              status: 'PASSED',
              faceMatch: expect.objectContaining({ passed: true }),
              gps: expect.objectContaining({ passed: true }),
              liveness: expect.objectContaining({ passed: true }),
            }),
          }),
        }),
      ]),
      { ordered: false },
    );
  });

  it('should reject attendance when face similarity is below threshold', async () => {
    SessionRepository.requireById.mockResolvedValue(openSession);
    EnrollmentRepository.findOne.mockResolvedValue(enrollment);
    faceRecognitionService.matchFaceDescriptor.mockResolvedValue({
      bestMatch: { score: 0.65, profileId: '65b8f9e2b0c3d9a0d8e70009' },
      isMatch: false,
      threshold: env.attendance.faceMatchThreshold,
    });
    gpsService.verifyStudentLocation.mockResolvedValue({
      withinRadius: true,
      distanceMeters: 10,
    });
    LivenessRepository.requireById.mockResolvedValue(livenessAttempt);

    await expect(
      attendanceService.createAttendanceRecords(openSession._id, [
        {
          student: '65b8f9e2b0c3d9a0d8e70002',
          verification: verificationPayload,
        },
      ]),
    ).rejects.toThrow('Attendance verification failed.');
  });

  it('should reject attendance when GPS distance exceeds allowed meters', async () => {
    SessionRepository.requireById.mockResolvedValue(openSession);
    EnrollmentRepository.findOne.mockResolvedValue(enrollment);
    faceRecognitionService.matchFaceDescriptor.mockResolvedValue({
      bestMatch: { score: 0.83, profileId: '65b8f9e2b0c3d9a0d8e70009' },
      isMatch: true,
      threshold: env.attendance.faceMatchThreshold,
    });
    gpsService.verifyStudentLocation.mockResolvedValue({
      withinRadius: false,
      distanceMeters: 42,
    });
    LivenessRepository.requireById.mockResolvedValue(livenessAttempt);

    await expect(
      attendanceService.createAttendanceRecords(openSession._id, [
        {
          student: '65b8f9e2b0c3d9a0d8e70002',
          verification: verificationPayload,
        },
      ]),
    ).rejects.toThrow('Attendance verification failed.');
  });

  it('should reject attendance when liveness attempt does not pass', async () => {
    SessionRepository.requireById.mockResolvedValue(openSession);
    EnrollmentRepository.findOne.mockResolvedValue(enrollment);
    faceRecognitionService.matchFaceDescriptor.mockResolvedValue({
      bestMatch: { score: 0.83, profileId: '65b8f9e2b0c3d9a0d8e70009' },
      isMatch: true,
      threshold: env.attendance.faceMatchThreshold,
    });
    gpsService.verifyStudentLocation.mockResolvedValue({
      withinRadius: true,
      distanceMeters: 15,
    });
    LivenessRepository.requireById.mockResolvedValue({
      ...livenessAttempt,
      status: 'FAIL',
      score: 0.25,
    });

    await expect(
      attendanceService.createAttendanceRecords(openSession._id, [
        {
          student: '65b8f9e2b0c3d9a0d8e70002',
          verification: verificationPayload,
        },
      ]),
    ).rejects.toThrow('Attendance verification failed.');
  });

  it('should reject attendance when session is not open', async () => {
    SessionRepository.requireById.mockResolvedValue({
      ...openSession,
      status: 'CLOSED',
    });

    await expect(
      attendanceService.createAttendanceRecords(openSession._id, [
        {
          student: '65b8f9e2b0c3d9a0d8e70002',
          verification: verificationPayload,
        },
      ]),
    ).rejects.toThrow('Attendance session must be OPEN to mark attendance.');
  });
});

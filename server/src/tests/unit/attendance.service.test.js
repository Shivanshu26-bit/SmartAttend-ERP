const env = require('../../config/env');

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
  facultyId: 'faculty-1',
  livenessAttemptId: 'liveness-1',
};

const openSession = {
  _id: 'session-1',
  status: 'OPEN',
  course: 'course-1',
  academicTerm: 'term-1',
  section: 'A',
};

const enrollment = {
  _id: 'enrollment-1',
  student: 'student-1',
  course: 'course-1',
  academicTerm: 'term-1',
  section: 'A',
  status: 'ENROLLED',
};

const livenessAttempt = {
  _id: 'liveness-1',
  student: 'student-1',
  attendanceSession: 'session-1',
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
      bestMatch: { score: 0.83, profileId: 'profile-1' },
      isMatch: true,
      threshold: env.attendance.faceMatchThreshold,
    });
    gpsService.verifyStudentLocation.mockResolvedValue({
      withinRadius: true,
      distanceMeters: 20,
      geofenceId: 'geofence-1',
      type: 'FACULTY_LOCATION',
    });
    LivenessRepository.requireById.mockResolvedValue(livenessAttempt);
    AttendanceRepository.insertMany.mockResolvedValue([{ _id: 'record-1' }]);

    const records = await attendanceService.createAttendanceRecords(
      openSession._id,
      [
        {
          student: 'student-1',
          verification: verificationPayload,
        },
      ],
      'user-1',
    );

    expect(records).toEqual([{ _id: 'record-1' }]);
    expect(AttendanceRepository.insertMany).toHaveBeenCalledWith(
      expect.arrayContaining([
        expect.objectContaining({
          attendanceSession: openSession._id,
          student: 'student-1',
          status: 'PRESENT',
          recordedBy: 'user-1',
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
      bestMatch: { score: 0.65, profileId: 'profile-1' },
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
          student: 'student-1',
          verification: verificationPayload,
        },
      ]),
    ).rejects.toThrow('Attendance verification failed.');
  });

  it('should reject attendance when GPS distance exceeds allowed meters', async () => {
    SessionRepository.requireById.mockResolvedValue(openSession);
    EnrollmentRepository.findOne.mockResolvedValue(enrollment);
    faceRecognitionService.matchFaceDescriptor.mockResolvedValue({
      bestMatch: { score: 0.83, profileId: 'profile-1' },
      isMatch: true,
      threshold: env.attendance.faceMatchThreshold,
    });
    gpsService.verifyStudentLocation.mockResolvedValue({
      withinRadius: true,
      distanceMeters: 42,
    });
    LivenessRepository.requireById.mockResolvedValue(livenessAttempt);

    await expect(
      attendanceService.createAttendanceRecords(openSession._id, [
        {
          student: 'student-1',
          verification: verificationPayload,
        },
      ]),
    ).rejects.toThrow('Attendance verification failed.');
  });

  it('should reject attendance when liveness attempt does not pass', async () => {
    SessionRepository.requireById.mockResolvedValue(openSession);
    EnrollmentRepository.findOne.mockResolvedValue(enrollment);
    faceRecognitionService.matchFaceDescriptor.mockResolvedValue({
      bestMatch: { score: 0.83, profileId: 'profile-1' },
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
          student: 'student-1',
          verification: verificationPayload,
        },
      ]),
    ).rejects.toThrow('Liveness verification failed.');
  });

  it('should reject attendance when session is not open', async () => {
    SessionRepository.requireById.mockResolvedValue({
      ...openSession,
      status: 'CLOSED',
    });

    await expect(
      attendanceService.createAttendanceRecords(openSession._id, [
        {
          student: 'student-1',
          verification: verificationPayload,
        },
      ]),
    ).rejects.toThrow('Attendance session must be OPEN to mark attendance.');
  });
});

const { getConnectionState } = require("../config/database");
const jwt = require("jsonwebtoken");
const env = require("../config/env");

const MOCK_USERS = {
  "admin@smartattend.edu": {
    _id: "65b8f9e2b0c3d9a0d8e70001",
    email: "admin@smartattend.edu",
    firstName: "System",
    lastName: "Admin",
    role: "ADMIN",
    status: "ACTIVE",
    universityId: "KRM-ADMIN-01",
    permissions: ["admin:all"]
  },
  "faculty1@smartattend.edu": {
    _id: "65b8f9e2b0c3d9a0d8e70002",
    email: "faculty1@smartattend.edu",
    firstName: "Amit",
    lastName: "Sharma",
    role: "FACULTY",
    status: "ACTIVE",
    universityId: "KRM-FAC-1001",
    facultyProfile: "65b8f9e2b0c3d9a0d8e70012",
    permissions: ["faculty:all"]
  },
  "student1@smartattend.edu": {
    _id: "65b8f9e2b0c3d9a0d8e70003",
    email: "student1@smartattend.edu",
    firstName: "Priya",
    lastName: "Gupta",
    role: "STUDENT",
    status: "ACTIVE",
    universityId: "KRM-STU-2026-1001",
    studentProfile: "65b8f9e2b0c3d9a0d8e70013",
    permissions: ["student:all"]
  },
  "parent@smartattend.edu": {
    _id: "65b8f9e2b0c3d9a0d8e70004",
    email: "parent@smartattend.edu",
    firstName: "Rajesh",
    lastName: "Gupta",
    role: "PARENT",
    status: "ACTIVE",
    universityId: "KRM-PARENT-01",
    permissions: ["parent:all"]
  }
};

const MOCK_FACULTY_PROFILE = {
  _id: "65b8f9e2b0c3d9a0d8e70012",
  user: {
    _id: "65b8f9e2b0c3d9a0d8e70002",
    firstName: "Amit",
    lastName: "Sharma",
    email: "faculty1@smartattend.edu"
  },
  employeeId: "KRM-FAC-1001",
  designation: "Associate Professor",
  specialization: ["Artificial Intelligence", "Machine Learning"],
  qualification: "Ph.D. Computer Science, IIT Delhi",
  experience: 8,
  department: {
    _id: "d-1",
    code: "AIML",
    name: "Artificial Intelligence & Machine Learning"
  },
  school: "School of Engineering & Technology (SOET)",
  assignedCourses: [
    { _id: "c-1", code: "AIML106", name: "Reinforcement Learning" },
    { _id: "c-2", code: "AIML104", name: "Machine Learning Foundations" }
  ],
  phone: "+91-9876543210",
  cabinNumber: "Block C, Room 304",
  joiningDate: "2018-07-15"
};

const MOCK_STUDENT_PROFILE = {
  _id: "65b8f9e2b0c3d9a0d8e70013",
  user: {
    _id: "65b8f9e2b0c3d9a0d8e70003",
    firstName: "Priya",
    lastName: "Gupta",
    email: "student1@smartattend.edu"
  },
  rollNumber: "KRM-STU-2026-1001",
  admissionYear: 2022,
  currentSemester: 6,
  section: "A",
  program: { _id: "p-1", name: "B.Tech Computer Science (AI & ML)", code: "BTCSA" },
  department: { _id: "d-1", code: "AIML", name: "Artificial Intelligence & Machine Learning" },
  school: "School of Engineering & Technology (SOET)",
  mentor: {
    user: { firstName: "Amit", lastName: "Sharma" },
    designation: "Associate Professor"
  },
  currentAddress: "A-47, Vasant Kunj, New Delhi - 110070",
  phone: "+91-9012345678",
  bloodGroup: "B+",
  attendance: 86.4,
  cgpa: 8.71
};

const MOCK_SESSIONS = [
  {
    _id: "s-demo-session-id",
    status: "OPEN",
    sessionDate: new Date().toISOString(),
    startTime: "09:00",
    endTime: "09:55",
    section: "A",
    sessionType: "LECTURE",
    mode: "IN_PERSON",
    location: "Block A, Room 201",
    course: {
      _id: "c-1",
      code: "AIML106",
      name: "Reinforcement Learning",
      title: "Reinforcement Learning"
    },
    faculty: {
      _id: "65b8f9e2b0c3d9a0d8e70012",
      user: { firstName: "Amit", lastName: "Sharma" }
    },
    attendanceCount: 18
  }
];

const demoModeMiddleware = (req, res, next) => {
  const dbState = getConnectionState();
  
  // If database is connected, proceed to normal mongoose router
  if (dbState.status === "connected") {
    return next();
  }

  // Database is offline — handle Failsafe Demo Mode mocks
  console.log(`[Failsafe Demo Mode] Intercepting ${req.method} ${req.path}`);

  // ─── 1. Health Check ─────────────────────────────────────────────────────
  if (req.path === "/health" || req.path === "/api/v1/health") {
    return res.status(200).json({
      success: true,
      data: {
        service: env.appName,
        status: "healthy (Failsafe Demo Mode)",
        environment: env.nodeEnv,
        uptime: process.uptime(),
        database: { code: 0, status: "disconnected (demo_bypass)" }
      }
    });
  }

  // ─── 2. Auth Login ───────────────────────────────────────────────────────
  if ((req.path.endsWith("/auth/login") || req.path.endsWith("/auth/google")) && req.method === "POST") {
    let email = req.body.email;
    if (req.path.endsWith("/auth/google")) {
      const idToken = req.body.idToken || "";
      if (idToken.startsWith("mock-google-token-")) {
        const parts = idToken.split("-");
        const role = parts[3] || "student";
        email = parts[4] || `${role}@smartattend.edu`;
      } else {
        email = "student1@smartattend.edu";
      }
    }

    const matchedUser = MOCK_USERS[email?.toLowerCase()];
    if (matchedUser) {
      const token = jwt.sign(
        { userId: matchedUser._id, role: matchedUser.role, permissions: matchedUser.permissions },
        env.jwt.accessSecret || "development_access_secret_change_before_production",
        { expiresIn: "24h" }
      );
      return res.status(200).json({
        success: true,
        message: "Login successful (Demo Mode)",
        data: { token, user: matchedUser }
      });
    }
    return res.status(401).json({
      success: false,
      message: "Invalid credentials. Use: admin@smartattend.edu | faculty1@smartattend.edu | student1@smartattend.edu | parent@smartattend.edu"
    });
  }

  // ─── 3. Auth Me ──────────────────────────────────────────────────────────
  if (req.path.endsWith("/auth/me") && req.method === "GET") {
    const authHeader = req.get("authorization");
    if (authHeader && authHeader.startsWith("Bearer ")) {
      const token = authHeader.split(" ")[1];
      try {
        const decoded = jwt.verify(token, env.jwt.accessSecret || "development_access_secret_change_before_production");
        const matchedUser = Object.values(MOCK_USERS).find(u => u._id === decoded.userId);
        if (matchedUser) {
          return res.status(200).json({ success: true, data: matchedUser });
        }
      } catch (err) { /* invalid token */ }
    }
    return res.status(401).json({ success: false, message: "Unauthorized (Demo Mode)" });
  }

  // ─── 4. Analytics & Proxy Detection ─────────────────────────────────────
  if (req.path.endsWith("/analytics/dashboard-stats")) {
    return res.status(200).json({
      success: true,
      data: {
        totalStudents: 210,
        totalFaculty: 24,
        totalDepartments: 10,
        totalCourses: 50,
        activeSessions: 1,
        overallAttendance: 84.6
      }
    });
  }

  if (req.path.endsWith("/analytics/proxy-summary")) {
    return res.status(200).json({
      success: true,
      data: {
        totalAttempts: 4,
        recentAttempts: [
          {
            _id: "p-1",
            attemptType: "FACE_MISMATCH",
            student: {
              rollNumber: "KRM-STU-2026-1005",
              user: { firstName: "Aditya", lastName: "Verma" }
            },
            timestamp: new Date().toISOString(),
            details: { score: 0.24 }
          },
          {
            _id: "p-2",
            attemptType: "GPS_DISTANCE",
            student: {
              rollNumber: "KRM-STU-2026-1012",
              user: { firstName: "Rahul", lastName: "Sharma" }
            },
            timestamp: new Date(Date.now() - 1000 * 60 * 10).toISOString(),
            details: { distanceMeters: 2450 }
          },
          {
            _id: "p-3",
            attemptType: "LIVENESS_FAILURE",
            student: {
              rollNumber: "KRM-STU-2026-1018",
              user: { firstName: "Sunil", lastName: "Patel" }
            },
            timestamp: new Date(Date.now() - 1000 * 60 * 25).toISOString(),
            details: { score: 0.31 }
          },
          {
            _id: "p-4",
            attemptType: "FACE_MISMATCH",
            student: {
              rollNumber: "KRM-STU-2026-1020",
              user: { firstName: "Neeraj", lastName: "Kumar" }
            },
            timestamp: new Date(Date.now() - 1000 * 60 * 40).toISOString(),
            details: { score: 0.18 }
          }
        ]
      }
    });
  }

  if (req.path.endsWith("/analytics/reports")) {
    return res.status(200).json({
      success: true,
      data: {
        departmentAttendance: [
          { name: "Computer Science & Engineering", code: "CSE", percentage: 89.2 },
          { name: "Artificial Intelligence & ML", code: "AIML", percentage: 84.5 },
          { name: "Electronics & Communication", code: "ECE", percentage: 81.3 },
          { name: "Mechanical Engineering", code: "ME", percentage: 79.8 }
        ],
        courseAttendance: [
          { name: "Machine Learning", code: "AIML104", percentage: 85 },
          { name: "Reinforcement Learning", code: "AIML106", percentage: 83.2 },
          { name: "Data Structures", code: "CS201", percentage: 91.4 },
          { name: "Operating Systems", code: "CS301", percentage: 88.7 }
        ],
        monthlyTrends: [
          { label: "Feb 2026", percentage: 82.1, totalRecords: 380 },
          { label: "Mar 2026", percentage: 84.5, totalRecords: 430 },
          { label: "Apr 2026", percentage: 83.2, totalRecords: 410 },
          { label: "May 2026", percentage: 85.8, totalRecords: 460 },
          { label: "Jun 2026", percentage: 84.6, totalRecords: 450 }
        ],
        studentRanking: [
          { rollNumber: "KRM-STU-2026-1001", firstName: "Priya", lastName: "Gupta", percentage: 98.4 },
          { rollNumber: "KRM-STU-2026-1003", firstName: "Anjali", lastName: "Singh", percentage: 96.2 },
          { rollNumber: "KRM-STU-2026-1007", firstName: "Divya", lastName: "Mehta", percentage: 94.8 }
        ]
      }
    });
  }

  if (req.path.endsWith("/analytics/alerts")) {
    return res.status(200).json({
      success: true,
      data: {
        students: [
          { _id: "s1", rollNumber: "KRM-STU-2026-1015", firstName: "Rohan", lastName: "Mehta", departmentCode: "CSE", percentage: 71.4 },
          { _id: "s2", rollNumber: "KRM-STU-2026-1022", firstName: "Vikram", lastName: "Yadav", departmentCode: "AIML", percentage: 68.9 },
          { _id: "s3", rollNumber: "KRM-STU-2026-1031", firstName: "Sahil", lastName: "Kapoor", departmentCode: "ECE", percentage: 63.2 }
        ],
        departmentWarnings: [
          { code: "CSE", count: 1 },
          { code: "AIML", count: 1 },
          { code: "ECE", count: 1 }
        ]
      }
    });
  }

  // Trigger warnings POST
  if ((req.path.endsWith("/analytics/warnings") || req.path.endsWith("/analytics/trigger-warnings")) && req.method === "POST") {
    return res.status(200).json({ success: true, data: { count: 3 } });
  }

  // ─── 5. Timetables ───────────────────────────────────────────────────────
  if (req.path.includes("/timetables")) {
    return res.status(200).json({
      success: true,
      data: [
        {
          _id: "t-1",
          startTime: "09:00",
          endTime: "09:55",
          dayOfWeek: "MONDAY",
          room: "Block A, Room 201",
          course: { _id: "c-1", code: "AIML106", name: "Reinforcement Learning", title: "Reinforcement Learning" },
          faculty: { _id: "65b8f9e2b0c3d9a0d8e70012", user: { firstName: "Amit", lastName: "Sharma" } }
        },
        {
          _id: "t-2",
          startTime: "11:00",
          endTime: "11:55",
          dayOfWeek: "MONDAY",
          room: "Block A, Room 202",
          course: { _id: "c-2", code: "AIML104", name: "Machine Learning Foundations", title: "Machine Learning Foundations" },
          faculty: { _id: "65b8f9e2b0c3d9a0d8e70012", user: { firstName: "Amit", lastName: "Sharma" } }
        },
        {
          _id: "t-3",
          startTime: "14:00",
          endTime: "14:55",
          dayOfWeek: "WEDNESDAY",
          room: "Block B, Lab 101",
          course: { _id: "c-1", code: "AIML106", name: "Reinforcement Learning Lab", title: "Reinforcement Learning Lab" },
          faculty: { _id: "65b8f9e2b0c3d9a0d8e70012", user: { firstName: "Amit", lastName: "Sharma" } }
        },
        {
          _id: "t-4",
          startTime: "09:00",
          endTime: "09:55",
          dayOfWeek: "FRIDAY",
          room: "Block A, Room 201",
          course: { _id: "c-2", code: "AIML104", name: "Machine Learning Foundations", title: "Machine Learning Foundations" },
          faculty: { _id: "65b8f9e2b0c3d9a0d8e70012", user: { firstName: "Amit", lastName: "Sharma" } }
        }
      ]
    });
  }

  // ─── 6. Faculty Profiles ─────────────────────────────────────────────────
  if (req.path.includes("/faculties") || req.path.includes("/faculty-profiles")) {
    // Single faculty profile by ID
    if (req.params?.id || req.path.endsWith("65b8f9e2b0c3d9a0d8e70012")) {
      return res.status(200).json({ success: true, data: MOCK_FACULTY_PROFILE });
    }
    // List
    return res.status(200).json({
      success: true,
      data: [MOCK_FACULTY_PROFILE],
      total: 1
    });
  }

  // ─── 7. Student Profiles ─────────────────────────────────────────────────
  if (req.path.includes("/students") || req.path.includes("/student-profiles")) {
    // Single student profile by ID
    if (req.params?.id || req.path.endsWith("65b8f9e2b0c3d9a0d8e70013")) {
      return res.status(200).json({ success: true, data: MOCK_STUDENT_PROFILE });
    }
    // List
    return res.status(200).json({
      success: true,
      data: [MOCK_STUDENT_PROFILE],
      total: 1
    });
  }

  // ─── 8. Liveness Challenge & Attempts ───────────────────────────────────
  if (req.path.endsWith("/liveness/challenges") && req.method === "POST") {
    return res.status(201).json({
      success: true,
      data: {
        _id: "challenge-demo-id",
        challengeId: "challenge-demo-id",
        challengeType: "BLINK",
        instruction: "Please blink twice slowly and naturally",
        targetConfidence: 0.85,
        expiresAt: new Date(Date.now() + 60000).toISOString()
      }
    });
  }

  if (req.path.endsWith("/liveness/attempts") && req.method === "POST") {
    return res.status(201).json({
      success: true,
      data: {
        _id: "attempt-demo-id",
        status: "PASS",
        passed: true,
        score: 0.92,
        challengeType: "BLINK"
      }
    });
  }

  // ─── 9. GPS / Location Verification ─────────────────────────────────────
  if (req.path.includes("/gps") || req.path.includes("/location")) {
    return res.status(200).json({
      success: true,
      data: {
        withinRadius: true,
        distanceMeters: 12.5,
        geofenceName: "SOET Campus Main Block",
        geofenceId: "geo-demo-id",
        latitude: req.body?.latitude || 28.4595,
        longitude: req.body?.longitude || 77.0266
      }
    });
  }

  // ─── 10. Face Recognition ─────────────────────────────────────────────────
  if (req.path.includes("/face") || req.path.includes("/recognition")) {
    return res.status(200).json({
      success: true,
      data: {
        passed: true,
        bestMatch: {
          score: 0.9485,
          studentId: "65b8f9e2b0c3d9a0d8e70013"
        },
        descriptor: Array(128).fill(0).map(() => Math.random())
      }
    });
  }

  // ─── 11. Sessions ─────────────────────────────────────────────────────────
  if (req.path.includes("/sessions")) {
    if (req.method === "POST") {
      const newSession = {
        _id: "s-demo-session-" + Date.now(),
        course: { _id: "c-1", code: "AIML106", name: "Reinforcement Learning", title: "Reinforcement Learning" },
        faculty: { _id: "65b8f9e2b0c3d9a0d8e70012", user: { firstName: "Amit", lastName: "Sharma" } },
        section: req.body.section || "A",
        status: "OPEN",
        sessionDate: req.body.sessionDate || new Date().toISOString(),
        startTime: req.body.startTime || "09:00",
        endTime: req.body.endTime || "09:55",
        location: req.body.location || "Block A, Room 201",
        sessionType: req.body.sessionType || "LECTURE",
        mode: req.body.mode || "IN_PERSON",
        attendanceCount: 0
      };
      return res.status(201).json({
        success: true,
        message: "Session created and opened successfully (Demo Mode)",
        data: newSession
      });
    }
    // Handle open/close/cancel actions
    if ((req.path.includes("/open") || req.path.includes("/close") || req.path.includes("/cancel")) && req.method === "PATCH") {
      return res.status(200).json({ success: true, data: { status: req.path.includes("/open") ? "OPEN" : "CLOSED" } });
    }
    // List sessions
    return res.status(200).json({
      success: true,
      data: MOCK_SESSIONS
    });
  }

  // ─── 12. Attendance Records ─────────────────────────────────────────────
  if (req.path.endsWith("/attendance/records") && req.method === "POST") {
    return res.status(201).json({
      success: true,
      message: "Attendance marked successfully (Demo Mode)",
      data: [
        {
          _id: "rec-demo-id",
          student: req.body.records?.[0]?.student || "65b8f9e2b0c3d9a0d8e70013",
          status: "PRESENT",
          recordedAt: new Date().toISOString(),
          metadata: {
            verificationResult: {
              status: "PASSED",
              faceMatch: { passed: true, score: 0.9485 },
              gps: { passed: true, distanceMeters: 12.5, withinRadius: true },
              liveness: { passed: true, score: 0.92 }
            }
          }
        }
      ]
    });
  }

  if (req.path.includes("/attendance")) {
    // Attendance history/records list
    return res.status(200).json({
      success: true,
      data: [
        {
          _id: "r-1",
          session: {
            course: { code: "AIML106", name: "Reinforcement Learning" },
            sessionDate: new Date(Date.now() - 86400000).toISOString(),
            startTime: "09:00",
            endTime: "09:55"
          },
          status: "PRESENT",
          recordedAt: new Date(Date.now() - 86400000).toISOString()
        },
        {
          _id: "r-2",
          session: {
            course: { code: "AIML104", name: "Machine Learning Foundations" },
            sessionDate: new Date(Date.now() - 172800000).toISOString(),
            startTime: "11:00",
            endTime: "11:55"
          },
          status: "PRESENT",
          recordedAt: new Date(Date.now() - 172800000).toISOString()
        }
      ],
      total: 2
    });
  }

  // ─── 13. Academic Terms ──────────────────────────────────────────────────
  if (req.path.includes("/academic-terms") || req.path.includes("/academic-term")) {
    return res.status(200).json({
      success: true,
      data: [
        {
          _id: "term-2026-odd",
          name: "Odd Semester 2025-26",
          code: "ODD-2025-26",
          startDate: "2025-08-01",
          endDate: "2025-12-31",
          status: "COMPLETED"
        },
        {
          _id: "term-2026-even",
          name: "Even Semester 2025-26",
          code: "EVEN-2025-26",
          startDate: "2026-01-06",
          endDate: "2026-05-31",
          status: "ACTIVE"
        }
      ]
    });
  }

  // ─── 14. Enrollments ────────────────────────────────────────────────────
  if (req.path.includes("/enrollments")) {
    return res.status(200).json({
      success: true,
      data: [
        {
          _id: "e-1",
          course: { _id: "c-1", code: "AIML106", name: "Reinforcement Learning" },
          section: "A",
          status: "ENROLLED"
        },
        {
          _id: "e-2",
          course: { _id: "c-2", code: "AIML104", name: "Machine Learning Foundations" },
          section: "A",
          status: "ENROLLED"
        }
      ]
    });
  }

  // ─── 15. Courses ─────────────────────────────────────────────────────────
  if (req.path.includes("/courses")) {
    return res.status(200).json({
      success: true,
      data: [
        { _id: "c-1", code: "AIML106", name: "Reinforcement Learning", title: "Reinforcement Learning", credits: 4 },
        { _id: "c-2", code: "AIML104", name: "Machine Learning Foundations", title: "Machine Learning Foundations", credits: 4 },
        { _id: "c-3", code: "AIML201", name: "Deep Learning", title: "Deep Learning", credits: 3 },
        { _id: "c-4", code: "AIML202", name: "Computer Vision", title: "Computer Vision", credits: 3 }
      ],
      total: 4
    });
  }

  // ─── 16. Departments ────────────────────────────────────────────────────
  if (req.path.includes("/departments")) {
    return res.status(200).json({
      success: true,
      data: [
        { _id: "d-1", code: "AIML", name: "Artificial Intelligence & Machine Learning" },
        { _id: "d-2", code: "CSE", name: "Computer Science & Engineering" },
        { _id: "d-3", code: "ECE", name: "Electronics & Communication Engineering" }
      ],
      total: 3
    });
  }

  // ─── 17. Notifications ───────────────────────────────────────────────────
  if (req.path.includes("/notifications")) {
    return res.status(200).json({
      success: true,
      data: [
        { _id: "n-1", title: "Session Created", message: "A new attendance session has been opened for AIML106.", read: false, createdAt: new Date().toISOString() },
        { _id: "n-2", title: "Attendance Reminder", message: "You have 2 classes today. Mark attendance before the session closes.", read: false, createdAt: new Date(Date.now() - 3600000).toISOString() },
        { _id: "n-3", title: "Welcome to SmartAttend", message: "Welcome to SmartAttend ERP — your AI-powered attendance management system.", read: true, createdAt: new Date(Date.now() - 86400000).toISOString() }
      ],
      unreadCount: 2
    });
  }

  // ─── 18. OD/Event Leave Requests ─────────────────────────────────────────
  if (req.path.includes("/od-leaves")) {
    if (req.method === "POST") {
      return res.status(201).json({
        success: true,
        data: { _id: "od-demo-id", status: "PENDING", createdAt: new Date().toISOString() },
        message: "Event/leave request submitted successfully (Demo Mode)"
      });
    }
    return res.status(200).json({
      success: true,
      data: [
        {
          _id: "od-1",
          title: "National AI Hackathon 2026",
          eventType: "TECHNICAL",
          fromDate: new Date(Date.now() + 5 * 86400000).toISOString(),
          toDate: new Date(Date.now() + 6 * 86400000).toISOString(),
          status: "PENDING",
          affectedLectures: [
            { course: "AIML106", dayOfWeek: "MONDAY", startTime: "09:00", endTime: "09:55" }
          ],
          createdAt: new Date().toISOString()
        }
      ]
    });
  }

  // ─── 19. Users ───────────────────────────────────────────────────────────
  if (req.path.includes("/users")) {
    return res.status(200).json({
      success: true,
      data: Object.values(MOCK_USERS),
      total: Object.keys(MOCK_USERS).length
    });
  }

  // ─── 20. Course Allocations ───────────────────────────────────────────────
  if (req.path.includes("/allocations") || req.path.includes("/course-allocations")) {
    return res.status(200).json({
      success: true,
      data: [
        {
          _id: "alloc-1",
          course: { _id: "c-1", code: "AIML106", name: "Reinforcement Learning" },
          faculty: { _id: "65b8f9e2b0c3d9a0d8e70012", user: { firstName: "Amit", lastName: "Sharma" } },
          section: "A",
          semester: 6,
          academicYear: "2025-26"
        },
        {
          _id: "alloc-2",
          course: { _id: "c-2", code: "AIML104", name: "Machine Learning Foundations" },
          faculty: { _id: "65b8f9e2b0c3d9a0d8e70012", user: { firstName: "Amit", lastName: "Sharma" } },
          section: "A",
          semester: 6,
          academicYear: "2025-26"
        }
      ],
      total: 2
    });
  }

  // ─── 21. Parent Dashboard ────────────────────────────────────────────────
  if (req.path.endsWith("/parents/children") || req.path.endsWith("/children")) {
    return res.status(200).json({
      success: true,
      data: [
        {
          _id: "65b8f9e2b0c3d9a0d8e70013",
          rollNumber: MOCK_STUDENT_PROFILE.rollNumber,
          user: MOCK_STUDENT_PROFILE.user
        }
      ]
    });
  }

  if (req.path.includes("/parents/children/") && req.path.includes("/dashboard")) {
    return res.status(200).json({
      success: true,
      data: {
        student: MOCK_STUDENT_PROFILE,
        attendance: {
          totalRecords: 22,
          presentRecords: 19,
          percentage: 86.4
        },
        cgpa: 8.71,
        history: [
          {
            _id: "h-1",
            recordedAt: new Date().toISOString(),
            status: "PRESENT",
            reason: "Standard Check-in"
          },
          {
            _id: "h-2",
            recordedAt: new Date(Date.now() - 86400000).toISOString(),
            status: "PRESENT",
            reason: "Standard Check-in"
          }
        ],
        grades: [],
        timetable: [],
        events: [],
        documents: [],
        odRequests: [],
        notifications: []
      }
    });
  }

  // ─── Default Fallback ────────────────────────────────────────────────────
  return res.status(200).json({
    success: true,
    data: [],
    message: "Demo Mode — no real data available"
  });
};

module.exports = { demoModeMiddleware };

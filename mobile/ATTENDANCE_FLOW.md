# SmartAttend Attendance Marking Flow

This document outlines the step-by-step pipeline for user authentication, face enrollment, location verification, and attendance submission from the mobile app to the backend.

```mermaid
sequenceDiagram
    autonumber
    actor Student
    participant Mobile App
    participant ERP Backend

    Note over Student, ERP Backend: 1. Authentication
    Student->>Mobile App: Enter Email & Password
    Mobile App->>ERP Backend: POST /api/v1/auth/login
    ERP Backend-->>Mobile App: { accessToken, refreshToken, user }
    Mobile App->>Mobile App: Save JWT securely in SecureStore

    Note over Student, ERP Backend: 2. Biometric Face Enrollment (Once)
    Student->>Mobile App: Captures Front, Left, Right Poses
    Mobile App->>ERP Backend: POST /api/v1/face/enrollments
    ERP Backend-->>Mobile App: Enrollment status = ENROLLED

    Note over Student, ERP Backend: 3. Session & Location Detection
    Mobile App->>ERP Backend: GET /api/v1/sessions?status=OPEN
    ERP Backend-->>Mobile App: Active open session list
    Mobile App->>Mobile App: Request user GPS coordinates (expo-location)
    Mobile App->>ERP Backend: POST /api/v1/gps/verify
    ERP Backend-->>Mobile App: Distance status (withinRadius: true/false)

    Note over Student, ERP Backend: 4. Verification & Submission Pipeline
    Mobile App->>ERP Backend: POST /api/v1/liveness/challenges
    ERP Backend-->>Mobile App: Challenge type & prompt (e.g. BLINK)
    Student->>Mobile App: Performs blink challenge
    Mobile App->>ERP Backend: POST /api/v1/liveness/attempts
    ERP Backend-->>Mobile App: challengeAttemptId, passed: true
    
    Student->>Mobile App: Capture face match frame
    Mobile App->>ERP Backend: POST /api/v1/face/match
    ERP Backend-->>Mobile App: isMatch: true, bestMatch score

    Mobile App->>ERP Backend: POST /api/v1/attendance/records
    ERP Backend-->>Mobile App: Created AttendanceRecord details (PRESENT)
```

---

## Consumer Endpoint Details

### 1. Login
* **Endpoint**: `POST /api/v1/auth/login`
* **Payload**:
  ```json
  {
    "email": "student1@smartattend.edu",
    "password": "Student@123456"
  }
  ```
* **Response**: Returns accessToken, refreshToken, and role-scoped student data.

### 2. Face Profile Enrollment
* **Endpoint**: `POST /api/v1/face/enrollments`
* **Payload**:
  ```json
  {
    "studentId": "65b8f9e2b0c3d9a0d8e70002",
    "descriptor": [0.05, 0.05, ... /* 128 elements */],
    "images": ["data:image/jpeg;base64,..."],
    "autoEnroll": true
  }
  ```

### 3. Active Sessions Query
* **Endpoint**: `GET /api/v1/sessions?status=OPEN`
* **Headers**: `Authorization: Bearer <accessToken>`

### 4. GPS Geofence Verification
* **Endpoint**: `POST /api/v1/gps/verify`
* **Payload**:
  ```json
  {
    "studentId": "65b8f9e2b0c3d9a0d8e70002",
    "latitude": 28.3664,
    "longitude": 77.0612,
    "geofenceId": "65b8f9e2b0c3d9a0d8e70008",
    "attendanceSessionId": "65b8f9e2b0c3d9a0d8e70001"
  }
  ```

### 5. Liveness Challenge
* **Endpoint**: `POST /api/v1/liveness/challenges`
* **Payload**:
  ```json
  {
    "studentId": "65b8f9e2b0c3d9a0d8e70002",
    "attendanceSessionId": "65b8f9e2b0c3d9a0d8e70001"
  }
  ```

### 6. Liveness Challenge Attempt
* **Endpoint**: `POST /api/v1/liveness/attempts`
* **Payload**:
  ```json
  {
    "challengeId": "65b8f9e2b0c3d9a0d8e70006",
    "studentId": "65b8f9e2b0c3d9a0d8e70002",
    "attendanceSessionId": "65b8f9e2b0c3d9a0d8e70001",
    "challengeType": "BLINK",
    "challengeValue": "Blink twice quickly",
    "score": 0.95,
    "passed": true
  }
  ```

### 7. Face Matching
* **Endpoint**: `POST /api/v1/face/match`
* **Payload**:
  ```json
  {
    "studentId": "65b8f9e2b0c3d9a0d8e70002",
    "descriptor": [0.05, 0.05, ... /* 128 elements */]
  }
  ```

### 8. Mark Attendance Record
* **Endpoint**: `POST /api/v1/attendance/records`
* **Payload**:
  ```json
  {
    "sessionId": "65b8f9e2b0c3d9a0d8e70001",
    "records": [
      {
        "student": "65b8f9e2b0c3d9a0d8e70002",
        "verification": {
          "descriptor": [0.05, 0.05, ... /* 128 elements */],
          "latitude": 28.3664,
          "longitude": 77.0612,
          "geofenceId": "65b8f9e2b0c3d9a0d8e70008",
          "livenessAttemptId": "65b8f9e2b0c3d9a0d8e70010"
        }
      }
    ]
  }
  ```

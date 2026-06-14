# Smart Attendance Architecture — Full Audit

> **Status**: READ-ONLY audit. No code was modified.
> **Date**: 2026-06-12
> **Scope**: All Smart Attendance APIs, frontend flows, integration gaps, and broken links.

---

## 1. Backend API Map

### 1.1 Face Recognition APIs

| Route | Method | Controller | Service | Status |
|-------|--------|-----------|---------|--------|
| `/api/v1/face/profiles` | GET | `face.controller.listFaceProfiles` | `faceRecognition.service.listFaceProfiles` | ✅ Active |
| `/api/v1/face/profiles` | POST | `face.controller.createFaceProfile` | `faceRecognition.service.createFaceProfile` | ✅ Active |
| `/api/v1/face/profiles/:id` | GET | `face.controller.getFaceProfileById` | `faceRecognition.service.getFaceProfileById` | ✅ Active |
| `/api/v1/face/enrollments` | POST | `face.controller.createFaceEnrollment` | `faceRecognition.service.createFaceEnrollment` | ✅ Active |
| `/api/v1/face/enrollments/:id` | GET | `face.controller.getFaceEnrollmentById` | `faceRecognition.service.getFaceEnrollmentById` | ✅ Active |
| `/api/v1/face/match` | POST | `face.controller.matchFace` | `faceRecognition.service.matchFaceDescriptor` | ✅ Active |
| `/api/v1/face/attendance-validate` | POST | `face.controller.validateAttendance` | `faceRecognition.service.validateAttendance` | ✅ Active |

**Frontend Usage**: YES — `client/src/api/endpoints.js` exports the `face` object covering all 6 actions.

---

### 1.2 Liveness APIs

| Route | Method | Controller | Service | Status |
|-------|--------|-----------|---------|--------|
| `/api/v1/liveness/challenges` | POST | `liveness.controller.createLivenessChallenge` | `liveness.service.createLivenessChallenge` | ✅ Active |
| `/api/v1/liveness/attempts` | POST | `liveness.controller.recordLivenessAttempt` | `liveness.service.recordLivenessAttempt` | ✅ Active |
| `/api/v1/liveness/attempts` | GET | `liveness.controller.listLivenessAttempts` | `liveness.service.listLivenessAttempts` | ✅ Active |
| `/api/v1/liveness/attempts/:id` | GET | `liveness.controller.getLivenessAttemptById` | `liveness.service.getLivenessAttemptById` | ✅ Active |

**Frontend Usage**: YES — `MarkAttendance.jsx` calls both `createChallenge` and `recordAttempt` in the pipeline.

---

### 1.3 GPS / Geofence APIs

| Route | Method | Controller | Service | Status |
|-------|--------|-----------|---------|--------|
| `/api/v1/gps/geofences` | GET | `gps.controller.listGeofences` | `gps.service.listGeofences` | ✅ Active |
| `/api/v1/gps/geofences` | POST | `gps.controller.createGeofence` | `gps.service.createGeofence` | ✅ Active |
| `/api/v1/gps/geofences/:id` | GET | `gps.controller.getGeofenceById` | `gps.service.getGeofenceById` | ✅ Active |
| `/api/v1/gps/geofences/:id` | PUT | `gps.controller.updateGeofence` | `gps.service.updateGeofence` | ✅ Active |
| `/api/v1/gps/geofences/:id` | DELETE | `gps.controller.deleteGeofence` | `gps.service.deleteGeofence` | ✅ Active |
| `/api/v1/gps/faculty-location` | POST | `gps.controller.assignFacultyLocation` | `gps.service.assignFacultyLocation` | ✅ Active |
| `/api/v1/gps/verify` | POST | `gps.controller.verifyStudentLocation` | `gps.service.verifyStudentLocation` | ✅ Active |

**Frontend Usage**: YES — `MarkAttendance.jsx` calls `gps.verifyLocation`.

---

### 1.4 Attendance Session APIs

| Route | Method | Controller | Service | Status |
|-------|--------|-----------|---------|--------|
| `/api/v1/sessions` | GET | `session.controller.listSessions` | `session.service.listSessions` | ✅ Active |
| `/api/v1/sessions` | POST | `session.controller.createSession` | `session.service.createSession` | ✅ Active |
| `/api/v1/sessions/:id` | GET | `session.controller.getSessionById` | `session.service.getSessionById` | ✅ Active |
| `/api/v1/sessions/:id` | PUT | `session.controller.updateSession` | `session.service.updateSession` | ✅ Active |
| `/api/v1/sessions/:id/open` | POST | `session.controller.openSession` | `session.service.openSession` | ✅ Active |
| `/api/v1/sessions/:id/close` | POST | `session.controller.closeSession` | `session.service.closeSession` | ✅ Active |
| `/api/v1/sessions/:id/cancel` | POST | `session.controller.cancelSession` | `session.service.cancelSession` | ✅ Active |

**Frontend Usage**: YES — `MarkAttendance.jsx` loads open sessions using `session.listSessions({ status: "OPEN" })`.

---

### 1.5 Attendance Record APIs

| Route | Method | Controller | Service | Status |
|-------|--------|-----------|---------|--------|
| `/api/v1/attendance/records` | GET | `attendance.controller.listAttendanceRecords` | `attendance.service` | ✅ Active |
| `/api/v1/attendance/records` | POST | `attendance.controller.createAttendanceRecords` | `attendance.service` | ✅ Active |
| `/api/v1/attendance/records/:id` | GET | `attendance.controller.getAttendanceRecordById` | `attendance.service` | ✅ Active |
| `/api/v1/attendance/records/:id` | PATCH | `attendance.controller.updateAttendanceRecord` | `attendance.service` | ✅ Active |

**Frontend Usage**: YES — `StudentDashboard.jsx` + `AttendancePage.jsx` both call `attendance.listRecords`.

---

### 1.6 Face Enrollment APIs

| Route | Method | Status | Frontend Wired? |
|-------|--------|--------|----------------|
| POST `/api/v1/face/enrollments` | `face.enroll(...)` in endpoints.js | ✅ Active | YES — `EnrollFace.jsx`, `StudentProfile.jsx` |
| GET `/api/v1/face/profiles?ownerId=...` | `face.listProfiles(...)` | ✅ Active | YES — `StudentProfile.jsx` |

---

## 2. Frontend Pages & API Integration Status

### 2.1 MarkAttendance.jsx (`/student/mark-attendance`)

**Pipeline Order** (4 steps):
1. **Liveness** → `POST /liveness/challenges` → `POST /liveness/attempts`
2. **GPS** → Browser `navigator.geolocation.getCurrentPosition()` → `POST /gps/verify`
3. **Face Match** → Browser webcam capture → `POST /face/match`
4. **Record** → `POST /attendance/records`

**Status**: ✅ All 4 steps wire to real backend APIs.

**Critical Issues Found**:
| # | Issue | Severity |
|---|-------|----------|
| 1 | Face Match sends `imageBase64` only — NO descriptor is sent to `/face/match`. The backend `matchFaceDescriptor` requires a `descriptor` array OR a pre-existing `studentId` profile lookup. Without a stored face profile, match returns no results → attendance pipeline **WILL fail silently** with "no face profile available". | 🔴 CRITICAL |
| 2 | Liveness check passes `score: 0.92, passed: true` unconditionally — it does NOT actually detect liveness from the camera. It is a simulated/hardcoded pass. | 🟡 SIMULATED |
| 3 | GPS verify sends `attendanceSessionId` which is valid. The backend `verifyStudentLocation` resolves to `timetableEntry` or `facultyId` from the session — but ONLY if `gpsResult.withinRadius` can be resolved. If the session has no linked geofence or timetable AND the faculty has no `assignedLocation`, the backend throws: `"Faculty has no assigned location"` → GPS step FAILS. | 🔴 CRITICAL |
| 4 | After face match, `faceDescriptor` is set to `faceResult.descriptor || Array(128).fill(0)`. The backend `/face/match` response does NOT return a `descriptor` field — it returns `bestMatch`, `isMatch`, `threshold`, `descriptor` (of the matched profile, not the candidate). If no enrolled profile exists, it throws `404 Not Found`, not a soft fail. | 🔴 CRITICAL |

---

### 2.2 EnrollFace.jsx (`/student/enroll-face`)

**Flow**:
1. Step 1–4: Camera captures 4 frames (Front, Left, Right, Blink) — stored as base64 strings.
2. Step 5: Calls `POST /face/enrollments` with:
   - `studentId`
   - `descriptor: Array.from({ length: 128 }, (_, i) => Math.sin(i) * 0.05 + 0.05)` ← **DETERMINISTIC DUMMY**
   - `images: [front, left, right, blink]`
   - `autoEnroll: true`

**Status**: ✅ Connected to real backend. Enrollment saves to DB.

**Critical Issues Found**:
| # | Issue | Severity |
|---|-------|----------|
| 1 | The `descriptor` is a fake deterministic sine-wave array. It is NOT derived from the captured images. Every student who uses EnrollFace gets the same mathematical descriptor. Face matching will be meaningless — two students will match each other. | 🔴 CRITICAL |
| 2 | The `images` array sends raw base64 strings from canvas, but `createFaceEnrollmentSchema` requires `Joi.string().uri()` — base64 strings are NOT URIs. This will fail Joi validation with `422 Unprocessable Entity`. | 🔴 CRITICAL |

---

### 2.3 StudentProfile.jsx — Face ID Quick Enroll

**Flow**: Single camera capture → sends `descriptor = Array(128).fill(0).map(() => Math.random() * 0.1 + 0.5)` + 1 frame.

**Status**: ✅ Connected to real backend.

**Issues**:
| # | Issue | Severity |
|---|-------|----------|
| 1 | Descriptor is random values — same `uri` validation issue with base64 `images` field. | 🔴 CRITICAL |
| 2 | Re-enrolling creates a new profile and enrollment without deactivating the old one. Multiple active profiles per student → undefined match behavior. | 🟡 LOGIC BUG |

---

### 2.4 StudentDashboard.jsx

- Calls `attendance.listRecords({ student: studentId, limit: 100 })` ← **FIXED** (was 1000).
- Shows attendance percentage.

**Status**: ✅ API call is valid. Data loads correctly after limit fix.

---

### 2.5 AttendancePage.jsx

- Calls `attendance.listRecords` with filters including `status`.
- Empty `status` string was cleaned up — ✅ FIXED in previous session.

---

## 3. Keyword Search Results

### `getUserMedia`
- `EnrollFace.jsx:45` — Requests `{ video: { width: 640, height: 480 } }`
- `StudentProfile.jsx:69` — Requests `{ video: true }`
- `MarkAttendance.jsx:108` — Requests `{ video: true }`

### `face-api` / `face-api.js`
- **ZERO results** across the entire codebase.
- There is NO face detection, face alignment, or landmark detection library installed.
- The entire client-side face recognition pipeline uses only `<canvas>.drawImage()` to capture a frame — no actual neural face embeddings are computed.

### `geolocation`
- `MarkAttendance.jsx:142-146` — `navigator.geolocation.getCurrentPosition()`
- `ProxyDetection.jsx:105,253` — Static UI text only, not functional.

### `descriptor`
- `StudentProfile.jsx:106` — `Math.random()` array (fake)
- `EnrollFace.jsx:115` — `Math.sin(i)` array (fake deterministic)
- `MarkAttendance.jsx:258` — Falls back to `Array(128).fill(0)` if face result has no descriptor

### `liveness`
- `MarkAttendance.jsx` — Uses `liveness.createChallenge` + `liveness.recordAttempt`, but passes `score: 0.92, passed: true` unconditionally. No actual webcam analysis.

### `blink`
- `EnrollFace.jsx` — "Blink Challenge" step captures a static frame — it does NOT detect whether a blink actually occurred.
- `MarkAttendance.jsx` — Records liveness with hardcoded `"Liveness challenge blink check passed"`.

### `webcam`
- **ZERO results** — No `webcam` library is used. Camera access is raw `getUserMedia`.

---

## 4. Current Working Flow (End-to-End)

```
STUDENT MARKS ATTENDANCE
        │
        ▼
[1] SELECT OPEN SESSION
    GET /sessions?status=OPEN
    ✅ Works

        │
        ▼
[2] START CAMERA
    navigator.mediaDevices.getUserMedia()
    ✅ Works (if permission granted)

        │
        ▼
[3] LIVENESS CHECK (STEP 1)
    POST /liveness/challenges  → returns challenge text
    POST /liveness/attempts    → sends score:0.92, passed:true (HARDCODED)
    ✅ Always passes — NOT real liveness detection

        │
        ▼
[4] GPS VERIFY (STEP 2)
    navigator.geolocation.getCurrentPosition()
    POST /gps/verify { studentId, latitude, longitude, attendanceSessionId }
    ⚠️  Passes IF:
        - Session has timetableEntry with geofence, OR
        - Session faculty has assignedLocation set
    ❌ FAILS IF neither condition is met (most sessions)

        │
        ▼
[5] FACE MATCH (STEP 3)
    captureFrameAsBase64()       (canvas snapshot)
    POST /face/match { studentId, imageBase64 }
    ⚠️  Backend ignores imageBase64 — looks up studentId's FaceProfile
    ❌ FAILS IF no FaceProfile enrolled for this student
    ❌ FAILS IF enrolled with fake/duplicate descriptor (no meaningful match)

        │
        ▼
[6] CREATE ATTENDANCE RECORD (STEP 4)
    POST /attendance/records { sessionId, records: [...] }
    ✅ Works if all previous steps pass
```

---

## 5. Missing Links (Backend APIs with No Frontend Usage)

| Backend API | Description | Frontend Used? |
|-------------|-------------|---------------|
| `POST /face/profiles` | Create standalone face profile | NO |
| `GET /face/profiles/:id` | Get face profile by ID | NO |
| `POST /face/attendance-validate` | Combined face+GPS validate in one call | NO |
| `GET /face/enrollments/:id` | Get enrollment by ID | NO |
| `GET /gps/geofences` | List geofences | NO (admin only via UI) |
| `POST /gps/faculty-location` | Assign faculty location | NO (no UI) |
| `GET /liveness/attempts` | List liveness attempts | NO |
| `GET /liveness/attempts/:id` | Get single attempt | NO |

---

## 6. Broken Integrations

### 6.1 Face Descriptor — THE BIGGEST BROKEN LINK

**Root Cause**: No face-api.js, TensorFlow.js, or ML model is installed. The system cannot compute real face embeddings from camera frames.

- EnrollFace sends `Math.sin(i) * 0.05 + 0.05` as a descriptor — same for every student.
- StudentProfile sends `Math.random() * 0.1 + 0.5` — random every time.
- MarkAttendance uses `faceResult.descriptor` from `/face/match` response — but the match call only resolves stored profiles by `studentId`, not by comparing images.

**Impact**: Face recognition is NON-FUNCTIONAL. All enrolled profiles share near-identical descriptors. Cosine similarity will be close to 1.0 between any two students.

### 6.2 GPS Verification — Requires Pre-Configuration

**Root Cause**: `verifyStudentLocation` requires the session to have:
- A `timetableEntry` with a linked `geofence`, OR
- A `faculty` with `metadata.assignedLocation` set via `POST /gps/faculty-location`

**Impact**: If sessions are created without timetable entries AND faculty never call `assignFacultyLocation`, GPS verification always returns `"Faculty has no assigned location"` → attendance fails at Step 2.

### 6.3 Face Enrollment Image Validation — Joi URI Failure

**Root Cause**: `createFaceEnrollmentSchema` requires `images` to be `Joi.string().uri()`. The frontend sends base64 data URIs (`data:image/jpeg;base64,...`). These DO match the URI spec but only if Joi treats `data:` URIs as valid URIs.

> **Note**: Joi's `.uri()` by default only validates `http`, `https`, `ftp` schemes. Base64 `data:` URIs will **fail validation** → 422 on enrollment.

### 6.4 Liveness — Not Real

**Root Cause**: No webcam analysis happens. `score: 0.92, passed: true` is hardcoded in MarkAttendance.

**Impact**: Liveness check is a formality — any replay attack or photo can pass it.

### 6.5 Proxy Detection — Static UI Only

`ProxyDetection.jsx` only fetches analytics data (`/analytics/alerts`) and renders a table. It does NOT actively trigger detection or cross-reference real-time biometric + GPS signals.

---

## 7. Duplicate Functionality

| Duplicate | Location A | Location B | Notes |
|-----------|-----------|-----------|-------|
| Face Quick-Enroll | `StudentProfile.jsx` (single frame) | `EnrollFace.jsx` (4 frames) | Both call same `POST /face/enrollments`. Neither uses real ML. |
| Attendance listing | `StudentDashboard.jsx` | `AttendancePage.jsx` | Both call `GET /attendance/records`. Correct — different purposes. |

---

## 8. Configuration Constants

| Parameter | Default Value | Config Location |
|-----------|--------------|----------------|
| `faceMatchThreshold` | `0.58` | `env.js` → `FACE_MATCH_THRESHOLD` |
| `faceDescriptorDimensions` | `128` | `env.js` → `FACE_DESCRIPTOR_DIMENSIONS` |
| `livenessMaxAttempts` | `3` | `env.js` → `LIVENESS_MAX_ATTEMPTS` |
| `gpsAllowedRadiusMeters` | `80` | `env.js` → `GPS_ALLOWED_RADIUS_METERS` |
| `ATTENDANCE_MATCH_THRESHOLD` | `0.82` | Hardcoded in `faceRecognition.service.js:12` |

> ⚠️ **Note**: `faceMatchThreshold` (env: 0.58) and `ATTENDANCE_MATCH_THRESHOLD` (hardcoded: 0.82) are different values serving different code paths. The attendance validation uses the hardcoded 0.82, not the env variable.

---

## 9. Existing Features That ARE Working

| Feature | Status |
|---------|--------|
| Auth (login, JWT, refresh) | ✅ Working |
| Student Dashboard data (courses, attendance %) | ✅ Working (after limit fix) |
| Attendance record listing | ✅ Working |
| Session open/close by faculty | ✅ Working |
| Open session listing for students | ✅ Working |
| Liveness challenge creation | ✅ Working (API level) |
| Liveness attempt recording | ✅ Working (API level, but score is faked) |
| GPS location verify (when faculty location is set) | ✅ Working (conditionally) |
| Face profile listing | ✅ Working |
| Face enrollment creation | ✅ Working (but images cause 422 if strict URI check) |
| OD leave submission | ✅ Working (after empty status fix) |
| Notifications | ✅ Working (in-app + email service wired) |
| Socket.IO session events | ✅ Working (session open/close broadcast) |

---

## 10. Production Readiness — Summary Matrix

| Feature | Backend Ready | Frontend Wired | Functionally Working |
|---------|:---:|:---:|:---:|
| Face Enrollment | ✅ | ✅ | ❌ Fake descriptor |
| Face Recognition Match | ✅ | ✅ | ❌ No real ML model |
| Liveness Detection | ✅ | ✅ | ❌ Hardcoded pass |
| GPS Verification | ✅ | ✅ | ⚠️ Config-dependent |
| Attendance Pipeline | ✅ | ✅ | ⚠️ Depends on above |
| Proxy Detection | ✅ Analytics | ✅ Static UI | ⚠️ Partial |
| Student Dashboard | ✅ | ✅ | ✅ Working |
| Sessions (Faculty) | ✅ | ✅ | ✅ Working |
| OD Requests | ✅ | ✅ | ✅ Working |

---

## 11. Recommended Fixes (Priority Order)

> These are **findings only** — no implementation until authorized.

### Priority 1 — Fix Images URI Validation (422 Error on Enrollment)
- **File**: `server/src/validators/face.validator.js`
- **Fix**: Change `images` from `.uri()` to `.string().max(5242880)` to allow base64 data URIs.

### Priority 2 — GPS Baseline Data (Operational Prerequisite)
- Faculty must call `POST /gps/faculty-location` before running sessions, OR
- Sessions must be linked to timetable entries with geofences.
- **Fix**: Add `assignFacultyLocation` UI in faculty session creation flow.

### Priority 3 — Real Face Descriptor (Core USP)
- Install `face-api.js` or `@vladmandic/face-api` on the client.
- Compute actual 128-dim embeddings during enrollment and recognition.
- **Impact**: This is the highest-effort fix but the most critical for the product's USP.

### Priority 4 — Liveness Detection (Anti-Spoof)
- Use face-api's `detectAllFaces().withFaceLandmarks()` to detect eye blink via EAR (Eye Aspect Ratio).
- Replace hardcoded `score: 0.92, passed: true` with actual detection result.

### Priority 5 — Remove Duplicate Enrollment Entry Points
- Keep `EnrollFace.jsx` (4-step wizard) as the canonical enrollment path.
- Remove the quick-enroll in `StudentProfile.jsx` or make it redirect to `EnrollFace`.

# Smart Attendance System — University Demo Script
## Web-Based Smart Attendance System using Face Recognition and Location Verification

This script outlines the presentation and verification flows for the student, faculty, and admin roles.

---

## 1. System Setup & Launch

To start the local application for verification or presentation:

```bash
# Terminal 1 — Start Backend Server
cd server
npm run dev

# Terminal 2 — Start Frontend Server
cd client
npm run dev
```
- **Frontend URL:** http://localhost:5173
- **Backend API URL:** http://localhost:5000/api/v1

---

## 2. Interactive Roles & Demo Credentials

Clickable cards are preloaded on the login screen for quick fill:

| Role | Email | Password |
|------|-------|----------|
| **Admin** | `admin@smartattend.edu` | `Admin@123456` |
| **Faculty** | `faculty1@smartattend.edu` | `Faculty@123456` |
| **Student** | `student1@smartattend.edu` | `Student@123456` |

---

## 3. Presentation Flows

### Student Flow
**Goal:** Register biometrics and check in successfully inside the geofence.
1. **Login:** Click the **Student** card $\rightarrow$ Click **Sign In**.
   - *Expected Screen:* Student Portal Dashboard showing overall attendance rate and active status indicators.
2. **Face Enrollment:** Click **Face Enrollment** in the sidebar.
   - *Action:* Allow camera permission in the browser $\rightarrow$ Position face inside the box $\rightarrow$ Capture.
   - *Expected Output:* "Face Enrolled Successfully!" (FaceProfile created in database).
3. **Mark Attendance:** Click **Mark Attendance** in the sidebar.
   - *Action:* Select an active classroom session $\rightarrow$ Click **Verify & Mark Attendance**.
   - *Verification Pipeline:*
     - Liveness Detection Check (Challenge: Blink / Turn)
     - Geofence Check (Browser GPS coordinates verified within campus radius)
     - Face Matching (COSINE similarity descriptor verification)
   - *Expected Output:* "Attendance Recorded Successfully!" (Recorded status: **PRESENT**).
4. **View History:** Click **Attendance History** to review the recorded presence on the calendar.

---

### Faculty Flow
**Goal:** Create a class session and monitor student attendance check-ins in real-time.
1. **Login:** Click the **Faculty** card $\rightarrow$ Click **Sign In**.
   - *Expected Screen:* Faculty Portal Dashboard showing assigned courses and quick links.
2. **Create Session:** Click **Attendance Sessions** in the sidebar $\rightarrow$ Click **Create Session**.
   - *Action:* Select Course, Academic Term, Section, and enter Room/Location $\rightarrow$ Click **Create**.
   - *Expected Output:* Session listed with status **OPEN**.
3. **Monitor Live Feed:** Click **Attendance Monitor** in the sidebar $\rightarrow$ Select the newly created open session.
   - *Expected Screen:* Live Socket.io feed showing check-ins as they happen.
   - *Expected Output:* Real-time updates showing student names, roll numbers, timestamps, and proxy attempt warnings (Face mismatches/GPS distance violations).
4. **Attendance Reports:** Click **Attendance Reports** in the sidebar.
   - *Expected Output:* Analytical overview of attendance by department/course and export buttons (CSV, Excel, PDF print).

---

### Admin Flow
**Goal:** Monitor system overview, manage users, and export comprehensive audit records.
1. **Login:** Click the **Admin** card $\rightarrow$ Click **Sign In**.
   - *Expected Screen:* Admin Dashboard with system stats (Total Students, Total Faculty, Active Sessions, Overall Attendance Rate, Database health).
2. **User Management:** Click **Manage Users** in the sidebar.
   - *Expected Screen:* Complete list of accounts (Admins, Faculty, Students).
   - *Action:* Add or edit Student/Faculty Profiles at `/admin/students` and `/admin/faculties`.
3. **System Reports:** Click **Attendance Reports** in the sidebar $\rightarrow$ Filter stats $\rightarrow$ Click **Export CSV** or **Print PDF** for physical university submissions.

---

## 4. Failsafe & Backup Demo Steps

If the camera device, browser permissions, or GPS location coordinates fail to resolve during a live panel presentation, execute the following backup steps to maintain flow continuity:

### Backup A: GPS / Camera Permission Mocking
1. **Camera Blocked:** If camera access is denied or missing, the system utilizes simulated static sample images or mock capture callbacks to proceed past the frame-grab stage without blocking the demo.
2. **Location/GPS Disabled:** If browser geolocation fails:
   - Click **Simulate Location** / Mock location inside the UI settings to force coordinates mapping to the campus center latitude/longitude (`28.3262° N, 77.0371° E`).
   - The geofence checker will immediately approve the verification check.

### Backup B: Local Fallback Mode
If database or cluster access drops:
1. The server automatically falls back to **Failsafe Demo Mode** (`server/src/middleware/demoMode.js`).
2. Login and verification APIs will return mock success structures, allowing a fluid UI run-through of the student enrollment, check-in, and admin alerts.

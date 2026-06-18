# Smart Attendance System using Face Recognition and Location Verification

A modern, web-based automated attendance system for educational institutions that combines facial biometrics and GPS location verification to eliminate proxy attendance.

---

## 🏛️ Project Overview
This project addresses the limitations of traditional, manual roll calls and card-based attendance systems, which are vulnerable to proxy marking. By integrating web-based face recognition, challenge-response liveness detection, and dynamic GPS geofencing, this system provides a secure, automated, and tamper-proof method to verify and record student attendance.

---

## 🎯 Objectives
- **Zero Proxies:** Eliminate proxy attendance by requiring face matching, live blink detection, and campus geofencing.
- **Automation:** Reduce classroom time spent on manual attendance logging.
- **Reporting:** Provide real-time dashboards and reports for students, faculty, and administrators.
- **Flexibility:** Allow faculty to open class attendance windows dynamically.

---

## 🔒 Core Features

### Student Portal
- **Login:** Secure authentication using academic credentials.
- **Face Enrollment:** Position face inside the webcam frame to extract and register a biometric face descriptor.
- **Mark Attendance:** Verify attendance for active classroom sessions through a secure 3-step verification pipeline (Liveness check, Geofence location confirmation, and Face Recognition match).
- **Attendance History:** Review recorded sessions and presence metrics.

### Faculty Portal
- **Attendance Sessions:** Open dynamic attendance windows for assigned classes, specifying courses, sections, and room locations.
- **Real-Time Monitor:** View student check-ins as they happen via live Socket.io feeds, with instant proxy alerts for distance or face mismatch violations.
- **Attendance Reports:** Review classroom stats and export logs (CSV, Excel, PDF print).

### Admin Console
- **User Profiles:** Manage accounts for students and faculty.
- **Attendance Audits:** View overall system stats and generated reports.

---

## 🏗️ System Tech Stack
- **Frontend Core:** React.js, Tailwind CSS, Lucide icons, Vite
- **Backend Core:** Node.js, Express.js, Mongoose, Socket.io
- **Database Engine:** MongoDB (Atlas clustered)
- **Biometric Matching:** Cosine similarity matching using 128-dimensional face descriptors.
- **GPS Location:** HTML5 Geolocation API combined with server-side haversine distance verification.

---

## 📂 Core Directory Structure
- **Backend Entry:** [server/src/server.js](file:///c:/Users/Shivanshu/Documents/Codex/2026-06-05/you-are-my-senior-software-architect/work/SmartAttend-ERP/server/src/server.js)
- **API Router Hub:** [server/src/routes/index.js](file:///c:/Users/Shivanshu/Documents/Codex/2026-06-05/you-are-my-senior-software-architect/work/SmartAttend-ERP/server/src/routes/index.js)
- **Biometric Matching Service:** [server/src/services/face.service.js](file:///c:/Users/Shivanshu/Documents/Codex/2026-06-05/you-are-my-senior-software-architect/work/SmartAttend-ERP/server/src/services/face.service.js)

---

## 🚀 Installation & Local Launch

### 1. Requirements
- Node.js >= 20.11.0
- MongoDB Atlas account or local installation

### 2. Environment Setup
Configure `.env` in `server/`:
```env
MONGODB_URI=your_mongodb_connection_string
PORT=5000
NODE_ENV=development
```

### 3. Setup Commands
```bash
# Install and launch server
cd server
npm install
npm run dev

# Install and launch client
cd ../client
npm install
npm run dev
```
The server runs on [http://localhost:5000](http://localhost:5000) and the client on [http://localhost:5173](http://localhost:5173).

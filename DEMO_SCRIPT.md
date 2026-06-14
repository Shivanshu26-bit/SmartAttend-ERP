# SmartAttend ERP — Judge Demo Script
## Smart Attendance System Using Face Recognition & Location Verification (Web-Based)

---

## System Startup (Do Before Demo)

```bash
# Terminal 1 — Backend
cd SmartAttend-ERP
npm run dev

# Frontend: http://localhost:5173
# Backend:  http://localhost:5000
```

---

## 3-Minute Judge Demo Flow

### PART 1 — Faculty Creates Session (45 seconds)

1. Open http://localhost:5173/login → Login page loads with 4 colored demo cards
2. Click **Faculty** card → Sign In → Dashboard: Prof. Amit Sharma
3. Click **Sessions** in sidebar → 1 OPEN session visible
4. Click **Create Session** → Modal opens (Course + Term dropdowns pre-filled)
5. Submit → Session created, status = OPEN

> **Talking Point:** "Faculty opens the classroom attendance window. Students can now mark themselves present — but only if they pass all 3 biometric and location checks."

---

### PART 2 — Student Marks Attendance (90 seconds)

1. Logout → Click **Student** demo card → Sign In → Dashboard: Priya Gupta
2. Click **Mark Attendance** → 1 open session: AIML106
3. Click session card to select → Start Camera
4. Click **Verify & Mark Attendance** → Pipeline starts:
   - Step 1: Liveness Check (BLINK) → **PASS 92%**
   - Step 2: GPS Verification → **PASS — 12.5m inside campus**
   - Step 3: Face Match → **PASS — 94.85% similarity**
   - Step 4: Record → **PRESENT**
5. Final Screen: "Attendance Recorded Successfully!" with full ✓ checklist

> **Talking Point:** "Our 4-layer verification prevents proxy attendance. Each step — liveness, GPS geofencing, and face recognition — must pass independently. A student outside campus or sending a friend will be blocked and logged as a fraud attempt."

---

### PART 3 — Admin Views Proxy Detection & Analytics (45 seconds)

1. Logout → Click **Admin** card → Sign In
2. Dashboard: 210 Students, 24 Faculty, 84.6% overall attendance
3. Click **Analytics** → Flagged students below threshold
4. Click **Proxy Detection** → 4 fraud incidents with details:
   - Aditya Verma — Face match 24% — BLOCKED
   - Rahul Sharma — 2450m outside campus — BLOCKED
   - Sunil Patel — Liveness failure 31% — BLOCKED
   - Neeraj Kumar — Face match 18% — BLOCKED

> **Talking Point:** "The system doesn't just block proxy attempts — it creates an audit trail admissible for disciplinary action. Admins can see exactly who tried, what biometric failed, and at what distance."

---

## Demo Credentials Quick Reference

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@smartattend.edu | Admin@123456 |
| Faculty | faculty1@smartattend.edu | Faculty@123456 |
| Student | student1@smartattend.edu | Student@123456 |
| Parent | parent@smartattend.edu | Parent@123456 |

> All credentials are pre-loaded as **clickable cards** on the login page.

---

## Key Differentiators

1. **Multi-modal Verification** — Face + Liveness + GPS in one atomic pipeline
2. **Proxy Detection Dashboard** — Real-time audit of every fraud attempt
3. **Failsafe Architecture** — App works even if cloud database is unreachable
4. **Role-Based Isolation** — Students see only their own data
5. **Event Duty Workflow** — Legitimate events can override attendance
6. **Parent Portal** — Real-time ward attendance visibility

---

## Tech Stack (For Q&A)

| Layer | Technology |
|-------|-----------|
| Frontend | React 18 + Vite 5 |
| Backend | Node.js + Express.js |
| Database | MongoDB (Mongoose) |
| Auth | JWT tokens |
| Face Recognition | Descriptor-based cosine similarity |
| GPS | Browser Geolocation + server geofence |
| Liveness | Multi-challenge detection |
| Real-time | Socket.io |

*Script version: Final Demo Day 2026-06-11*

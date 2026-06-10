# SmartAttend ERP — University Operating System & Attendance Platform

SmartAttend ERP is a university-scale operations platform and automated student check-in system featuring face biometrics, dynamic geofencing, and internal gradebooks/transcripts engines.

---

## 🏛️ Project Overview
This project solves student attendance spoofing and university operations redundancy. It replaces traditional manual roll calls with facial matching, liveness detection, and GPS checks while unifying student, parent, faculty, placement officer, and admin dashboards into a single responsive web interface.

---

## 🔒 Core Features

- **Facial Biometrics & Spoof Defense**: Runs challenge-based blink testing and face descriptor matching (0.58 distance threshold).
- **GPS Geofencing**: Enforces dynamic check-in radiuses (default 80 meters) around configured classrooms.
- **Academic ERP Suite**: Timetable slots scheduler, Internal gradebook, dynamially generated transcript print sheets, and NOC document approvals workflows.
- **Parent Portal**: Real-time linked child tracking, deficit attendance warnings, and results alerts.
- **Placements Desk**: Company drive schedulers, automated branch/CGPA cutoff filters, and officer applicant-tracking consoles.
- **Fee Management**: Accrued late fine equations, outstanding balance checks, and simulated payments logs.

---

## 🏗️ System Tech Stack
- **Backend Core**: Node.js, Express.js, Mongoose, Socket.io
- **Frontend Core**: React.js, Tailwind CSS, Lucide icons, Vite
- **Database Engine**: MongoDB (Atlas clustered)
- **Security Middlewares**: Helmet, Rate-Limiters, Mongo-Sanitize, Winston loggers

---

## 📂 Core Directory Structure

- **Backend Entry**: [server/src/server.js](file:///c:/Users/Shivanshu/Documents/Codex/2026-06-05/you-are-my-senior-software-architect/work/SmartAttend-ERP/server/src/server.js)
- **API Router Hub**: [server/src/routes/index.js](file:///c:/Users/Shivanshu/Documents/Codex/2026-06-05/you-are-my-senior-software-architect/work/SmartAttend-ERP/server/src/routes/index.js)
- **Role Constants**: [shared/constants/roles.js](file:///c:/Users/Shivanshu/Documents/Codex/2026-06-05/you-are-my-senior-software-architect/work/SmartAttend-ERP/shared/constants/roles.js)
- **Biometric Matching Service**: [server/src/services/face.service.js](file:///c:/Users/Shivanshu/Documents/Codex/2026-06-05/you-are-my-senior-software-architect/work/SmartAttend-ERP/server/src/services/face.service.js)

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

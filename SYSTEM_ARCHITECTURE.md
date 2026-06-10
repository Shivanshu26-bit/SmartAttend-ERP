# SmartAttend ERP — System Architecture

This document outlines the architectural patterns, components, and data flows of the SmartAttend ERP application.

---

## 🏗️ Architecture Overview

SmartAttend ERP follows a decoupled Client-Server architecture utilizing single-page React frontend applications and Node.js REST API backends.

```mermaid
graph LR
    A[React Client / Vite] <-->|HTTPS REST & WebSockets| B[Node.js Express Server]
    B <-->|Mongoose ODM| C[(MongoDB Atlas)]
```

---

## 💻 1. Frontend Architecture
- **State Management**: Built on lightweight React Context and `zustand` stores.
- **Routing Module**: `react-router-dom` protected routes verify token validation and roles on load.
- **UI Components**: Dark-mode glassmorphic components structured in [client/src/components/](file:///c:/Users/Shivanshu/Documents/Codex/2026-06-05/you-are-my-senior-software-architect/work/SmartAttend-ERP/client/src/components).

---

## 🔌 2. Backend Architecture
- **Router Layer**: Routes map URLs directly to controllers while running Joi validator schemas and security middleware.
- **Controller Layer**: Handles request parsing, validates session inputs, and directs tasks to Services.
- **Service Layer**: House business logic (biometric distance matching, auto accrued fine equations, SGPA/CGPA algorithms).
- **Repository Layer**: Custom Mongoose wrapper class [BaseRepository.js](file:///c:/Users/Shivanshu/Documents/Codex/2026-06-05/you-are-my-senior-software-architect/work/SmartAttend-ERP/server/src/repositories/base.repository.js) implements lean queries (`.lean()`) and soft-delete defaults.

---

## 🔑 3. Core Operational Workflows

### A. Authentication & Session Flow
1. Client POSTs credentials to `/api/v1/auth/login`.
2. Server queries User collections, verifies bcrypt hashes, signs Access Token (15 mins) and Refresh Token (7 days).
3. Access Token is returned in JSON response; Refresh Token is set in secure HttpOnly cookie.

### B. Biometric Check-in Workflow
```mermaid
sequenceDiagram
    participant Student as Student App
    participant Server as Express Server
    participant DB as MongoDB
    Student->>Server: 1. Fetch Blink Challenge
    Server-->>Student: Return challenge instructions (Left / Right / Close)
    Student->>Server: 2. Submit Location Coordinates & Face Image
    Note over Server: Match coordinates against Geofence radius
    Note over Server: Match face descriptors against FaceProfile
    Server->>DB: Write present status to AttendanceRecords
    Server-->>Student: Return SUCCESS / INELIGIBLE exception
```
- **GPS Distance Match**: Uses Haversine spherical distance logic inside `gps.service.js`.
- **Facial Descriptor Check**: Matches Euclidean distances of 128-dimensional floats.

# SmartAttend ERP — Database Schemas & Relations

This document profiles all MongoDB collections, schemas mapping, relationships, and configured compound indexes.

---

## 🗄️ Collections Schema Directory

### 1. User Collection
- **Schema**: `User.model.js`
- **Fields**: `email` (String), `passwordHash` (String), `role` (enum: ADMIN, FACULTY, STUDENT, PARENT, PLACEMENT_OFFICER), `status` (enum: ACTIVE, INACTIVE), `isDeleted` (Boolean).
- **Indexes**: 
  - Unique email index: `{ email: 1 }` (Partial unique: `isDeleted: false`)
  - Unique university id: `{ universityId: 1 }` (Partial unique: `isDeleted: false, universityId: { $exists: true }`)

### 2. ParentProfile Collection
- **Schema**: `ParentProfile.model.js`
- **Fields**: `user` (ObjectId -> User), `students` ([ObjectId -> Student]), `relationship` (String).
- **Indexes**: Unique parent user ID: `{ user: 1 }`

### 3. AttendanceRecord Collection
- **Schema**: `AttendanceRecord.model.js`
- **Fields**: `attendanceSession` (ObjectId), `student` (ObjectId), `status` (enum: PRESENT, ABSENT, ON_LEAVE), `recordedAt` (Date), `isDeleted` (Boolean).
- **Compound Indexes**:
  - Unique student session constraint: `{ attendanceSession: 1, student: 1 }` (Unique partial: `isDeleted: false`)
  - Student attendance history scan: `{ student: 1, status: 1, recordedAt: -1 }`
  - Session roster check-ins: `{ attendanceSession: 1, status: 1 }`

### 4. Gradebook Collection
- **Schema**: `Gradebook.model.js`
- **Fields**: `student` (ObjectId), `course` (ObjectId), `academicTerm` (ObjectId), `midTermMarks` (Number), `assignmentMarks` (Number), `endTermMarks` (Number), `totalMarks` (Number), `grade` (String), `gradePoints` (Number).
- **Compound Indexes**:
  - Unique record constraint: `{ student: 1, course: 1, academicTerm: 1 }` (Unique partial: `isDeleted: false`)

### 5. PlacementDrive Collection
- **Schema**: `PlacementDrive.model.js`
- **Fields**: `company` (ObjectId), `title` (String), `package` (Number), `cgpaCutoff` (Number), `branches` ([String]), `batch` (String), `status` (String).
- **Indexes**: `{ company: 1 }`, `{ batch: 1 }`

---

## 🛡️ Role-Based Hierarchy & Access Control

Roles are ordered by system permissions levels:
1. **ADMIN**: Full access to logs, configurations, database syncs, and overrides.
2. **PLACEMENT_OFFICER**: Create job drives, view applicant details, shortlist students.
3. **FACULTY**: Mark attendance sessions, issue internal grade sheets, manage student rosters.
4. **STUDENT**: View course timetables, check attendance %, apply for placement drives, pay dues.
5. **PARENT**: View child performance, CGPA, low attendance warnings, outstanding fee alerts.

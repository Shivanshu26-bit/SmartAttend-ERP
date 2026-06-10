# SmartAttend ERP — API Endpoints Reference Manual

All backend REST API endpoints are prefix-configured (default `/api/v1`).

---

## 🔑 1. Authentication Endpoints

### POST `/auth/login`
- **Authentication**: None
- **Request Body**:
  ```json
  {
    "email": "student1@smartattend.edu",
    "password": "Password@123456"
  }
  ```
- **Response**:
  ```json
  {
    "success": true,
    "data": {
      "accessToken": "ey...",
      "user": {
        "email": "student1@smartattend.edu",
        "role": "STUDENT"
      }
    }
  }
  ```
- **Rate Limit**: Max 10 requests per minute per IP.

---

## 📊 2. Attendance Endpoints

### POST `/attendance/records`
- **Authentication**: JWT (Bearer Token)
- **Role Access**: FACULTY, ADMIN
- **Request Body**:
  ```json
  {
    "attendanceSession": "6a283d66ca6f53e6c7b66b0c",
    "student": "6a282ea9de90aaa1a17f9a26",
    "status": "PRESENT"
  }
  ```

### PATCH `/attendance/records/:id`
- **Authentication**: JWT (Bearer Token)
- **Role Access**: FACULTY, ADMIN
- **Request Body**:
  ```json
  {
    "status": "EXCUSED",
    "reason": "Medical leave approved by admin"
  }
  ```

---

## 👪 3. Parent Portal Endpoints

### GET `/parents/children`
- **Authentication**: JWT
- **Role Access**: PARENT
- **Response**: List of linked student documents (IDs, roll numbers, names).

### GET `/parents/children/:studentId/dashboard`
- **Authentication**: JWT
- **Role Access**: PARENT
- **Response**: Returns child attendance statistics, CGPA, grades, calendar timeline, and defaulter warning status.

---

## 💼 4. Placement Portal Endpoints

### POST `/placements/drives`
- **Authentication**: JWT
- **Role Access**: PLACEMENT_OFFICER, ADMIN
- **Request Body**:
  ```json
  {
    "company": "6a283d66ca6f53e6c7b66b0b",
    "title": "Graduate SWE Trainee",
    "jobRole": "SWE",
    "package": 12,
    "branches": ["CSE", "ECE"],
    "cgpaCutoff": 7.5,
    "batch": "2026"
  }
  ```

### POST `/placements/drives/:driveId/apply`
- **Authentication**: JWT
- **Role Access**: STUDENT
- **Request Body**:
  ```json
  {
    "resumeUrl": "https://drive.google.com/xyz-resume"
  }
  ```

---

## 💳 5. Fee Management Endpoints

### GET `/fees/balances`
- **Authentication**: JWT
- **Role Access**: STUDENT, PARENT, ADMIN
- **Response**: Returns outstanding tuition/exam bills, accrued fines, and amount paid.

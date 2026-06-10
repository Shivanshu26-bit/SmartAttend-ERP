# SmartAttend ERP — Step-by-Step Project Walkthrough

This guide provides a step-by-step sequence to demonstrate the entire university operations and biometric attendance flow.

---

## 🔑 Phase 1: Authentication & Credentials Seed

Use the following seeded accounts to log in and show the role interfaces:

1. **Administrator Profile**:
   - **Email**: `admin@smartattend.edu`
   - **Password**: `Admin@123456`
2. **Faculty Profile**:
   - **Email**: `faculty1@smartattend.edu`
   - **Password**: `Faculty@123456`
3. **Student Profile**:
   - **Email**: `student1@smartattend.edu`
   - **Password**: `Password@123456`
4. **Parent Profile**:
   - **Email**: `parent@smartattend.edu`
   - **Password**: `Parent@123456`
5. **Placement Officer Profile**:
   - **Email**: `po@smartattend.edu`
   - **Password**: `PO@123456`

---

## 🏛️ Phase 2: Live Demo Walkthrough Sequence

### Step 1: Admin Panel Dashboard & Setup
1. Log in as `admin@smartattend.edu`.
2. Navigate to **Academic Calendar** to post dynamic exams or holidays.
3. Open **Fee Management** configurations panel and add semester structures base fees (Tuition, Exam, other charges).
4. Review the system audit trail logs at **Audit Logs**.

### Step 2: Faculty Session Launch
1. Log in as `faculty1@smartattend.edu`.
2. Click on **Sessions** and create a new class slot (e.g. *Introduction to Programming*).
3. Open **Attendance Monitor** dashboard. The student roster list is initially empty.

### Step 3: Student Geofenced Facial Check-in
1. Log in as `student1@smartattend.edu` on a camera-equipped browser.
2. Click **Mark Attendance** in the sidebar.
3. The app fetches location GPS coordinates and prompts for facial verification.
4. Completes the random blink liveness challenge, snaps a check-in image, and uploads.
5. Location matching geofence coordinates and face matching verify successfully.
6. Refreshes the student page to see attendance stats increase.

### Step 4: Parent Child Tracking
1. Log in as `parent@smartattend.edu`.
2. Select your child from the linked students dropdown.
3. Monitor child's real-time overall attendance %, exam schedule timeline, internal GPA transcript sheets, and dues status.
4. Shows a **Low Attendance Defaulter Alert** banner if child's attendance goes below 75%.

# Attendance Simulation Report

This report documents the simulated attendance flows implemented in the frontend and how to exercise them.

Pages added:

- `client/src/pages/student/MarkAttendance.jsx` — Student attendance marking UI with simulation modes.
- `client/src/pages/faculty/AttendanceMonitor.jsx` — Faculty monitoring UI for open sessions.
- `client/src/components/AttendanceResult.jsx` — Result view for success/failure.

Simulation scenarios (select in the UI):

- `Simulate: Success` — Runs through liveness -> GPS -> face checks and reports success (simulated). Creates a simulated attendance record locally in UI.
- `Simulate: Face mismatch` — Simulates a failing face match and shows failure details.
- `Simulate: GPS failure` — Simulates being outside geofence.
- `Simulate: Liveness failure` — Simulates failed liveness attempt.
- `Real flow` — Attempts to call real backend endpoints (requires the backend running and user authenticated).

How to run the simulations locally:

1. Start the backend (default `http://localhost:3000`) and the frontend dev server.
2. Login as a student in the frontend.
3. Open `Mark Attendance` page and select an open session.
4. Choose a simulation scenario and click `Start`.

Notes and limitations:

- The frontend simulation path does not perform actual camera capture or descriptor extraction. It simulates responses so you can validate UI flows and error handling without a face SDK.
- `Real flow` attempts to call the backend endpoints:
  - `POST /liveness/challenges`
  - `POST /liveness/attempts`
  - `POST /gps/verify`
  - `POST /face/attendance-validate`
  - `POST /attendance/records`
    These require a running backend, valid user authentication (JWT), and realistic payloads (descriptors, coords).

Test cases performed (documented expected behavior):

- Successful attendance: UI shows success screen.
- Face mismatch: UI shows failure with reason `FACE_MISMATCH`.
- GPS failure: UI shows failure with reason `GPS_FAILED`.
- Liveness failure: UI shows failure with reason `LIVENESS_FAILED`.

If you want, I can extend the simulation to include a small Node script that will call the backend endpoints to perform automated simulations (requires valid JWT). Say the word and I'll add it.

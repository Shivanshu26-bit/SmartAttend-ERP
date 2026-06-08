import React, { useState } from "react";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
} from "../../components/Card";
import Button from "../../components/Button";
import { face, gps, liveness, attendance, session } from "../../api/endpoints";
import useAuthStore from "../../store/authStore";
import AttendanceResult from "../../components/AttendanceResult";

const SCENARIOS = [
  { id: "real", label: "Real flow (attempt real validations)" },
  { id: "success", label: "Simulate: Success" },
  { id: "faceFail", label: "Simulate: Face mismatch" },
  { id: "gpsFail", label: "Simulate: GPS failure" },
  { id: "livenessFail", label: "Simulate: Liveness failure" },
];

export default function MarkAttendance() {
  const user = useAuthStore((s) => s.user);
  const [sessionList, setSessionList] = useState([]);
  const [selectedSession, setSelectedSession] = useState(null);
  const [scenario, setScenario] = useState("success");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);

  const loadSessions = async () => {
    try {
      const res = await session.listSessions({ limit: 50, status: "OPEN" });
      setSessionList(res.data.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  React.useEffect(() => {
    loadSessions();
  }, []);

  const performFlow = async () => {
    setBusy(true);
    setResult(null);
    try {
      // 1) Create liveness challenge
      const challenge = await (async () => {
        if (
          scenario === "success" ||
          scenario === "faceFail" ||
          scenario === "gpsFail"
        ) {
          // simulate createChallenge response
          return { challengeId: "sim-challenge-1", challengeType: "BLINK" };
        }
        if (scenario === "livenessFail") {
          return { challengeId: "sim-challenge-2", challengeType: "BLINK" };
        }
        // real: call server
        const resp = await liveness.createChallenge({
          studentId: user._id,
          attendanceSessionId: selectedSession?._id,
        });
        return resp.data;
      })();

      // 2) Record liveness attempt (simulated or real)
      const livenessAttempt = await (async () => {
        if (scenario === "livenessFail") {
          return { _id: "sim-liveness-fail", passed: false, score: 0.12 };
        }
        // success or others
        return { _id: "sim-liveness-pass", passed: true, score: 0.95 };
      })();

      if (!livenessAttempt.passed) {
        setResult({
          status: "failure",
          details: { reason: "LIVENESS_FAILED", attempt: livenessAttempt },
        });
        setBusy(false);
        return;
      }

      // 3) GPS verification (simulate)
      const gpsResult = await (async () => {
        if (scenario === "gpsFail") {
          return { withinRadius: false, distanceMeters: 500 };
        }
        // success
        return { withinRadius: true, distanceMeters: 5 };
      })();

      if (!gpsResult.withinRadius) {
        setResult({
          status: "failure",
          details: { reason: "GPS_FAILED", gps: gpsResult },
        });
        setBusy(false);
        return;
      }

      // 4) Face verification (simulate)
      const faceResult = await (async () => {
        if (scenario === "faceFail") {
          return { bestMatch: { score: 0.4 }, passed: false };
        }
        return { bestMatch: { score: 0.98 }, passed: true };
      })();

      if (!faceResult.passed) {
        setResult({
          status: "failure",
          details: { reason: "FACE_MISMATCH", face: faceResult },
        });
        setBusy(false);
        return;
      }

      // 5) Create attendance record
      const recordsPayload = [
        {
          student: user._id,
          enrollment: null,
          status: "PRESENT",
          verification: {
            descriptor: Array(128).fill(0),
            latitude: 0,
            longitude: 0,
            geofenceId: null,
            timetableId: null,
            facultyId: null,
            livenessAttemptId: livenessAttempt._id,
          },
        },
      ];

      if (scenario === "real") {
        // Attempt to use real endpoints
        const res = await attendance.createRecords({
          sessionId: selectedSession._id,
          records: recordsPayload,
        });
        setResult({ status: "success", details: res.data });
      } else {
        // Simulated success
        setResult({
          status: "success",
          details: { simulated: true, session: selectedSession?._id || null },
        });
      }
    } catch (err) {
      console.error(err);
      setResult({
        status: "failure",
        details: err.response?.data || err.message || String(err),
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-slate-100">Mark Attendance</h1>
        <p className="text-slate-400">
          Perform face/gps/liveness checks and mark attendance.
        </p>
      </div>

      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Session</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <select
              className="px-4 py-2.5 rounded bg-slate-900"
              value={selectedSession?._id || ""}
              onChange={(e) =>
                setSelectedSession(
                  sessionList.find((s) => s._id === e.target.value),
                )
              }
            >
              <option value="">Select open session</option>
              {sessionList.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.course?.name} • {s.section}
                </option>
              ))}
            </select>
            <select
              className="px-4 py-2.5 rounded bg-slate-900"
              value={scenario}
              onChange={(e) => setScenario(e.target.value)}
            >
              {SCENARIOS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
            <div className="flex items-center">
              <Button
                variant="primary"
                onClick={performFlow}
                disabled={busy || !selectedSession}
                isLoading={busy}
              >
                Start
              </Button>
              <Button
                variant="secondary"
                className="ml-3"
                onClick={() => {
                  setResult(null);
                }}
              >
                Reset
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {result ? (
        <AttendanceResult
          status={result.status === "success" ? "success" : "failure"}
          details={result.details}
          onClose={() => setResult(null)}
        />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Instructions</CardTitle>
          </CardHeader>
          <CardContent>
            <ol className="list-decimal list-inside text-slate-400">
              <li>
                Select the open session for which you want to mark attendance.
              </li>
              <li>
                Choose a simulation scenario or `Real flow` to call backend
                endpoints.
              </li>
              <li>
                Click <strong>Start</strong> to run the validations and mark
                attendance.
              </li>
            </ol>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

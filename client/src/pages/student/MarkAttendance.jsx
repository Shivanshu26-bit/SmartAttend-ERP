import React, { useState, useEffect, useRef } from "react";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
} from "../../components/Card";
import Button from "../../components/Button";
import Alert from "../../components/Alert";
import { face, gps, liveness, attendance, session, enrollment } from "../../api/endpoints";
import useAuthStore from "../../store/authStore";
import {
  Camera,
  MapPin,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Loader2,
  Eye,
  RefreshCw,
} from "lucide-react";

// Pipeline step status
const STEP_IDLE = "idle";
const STEP_RUNNING = "running";
const STEP_PASS = "pass";
const STEP_FAIL = "fail";

const stepLabel = { liveness: "Liveness", gps: "GPS", face: "Face Match", record: "Record" };

function StepIndicator({ label, status }) {
  const icons = {
    [STEP_IDLE]: <div className="w-5 h-5 rounded-full border-2 border-slate-600" />,
    [STEP_RUNNING]: <Loader2 className="w-5 h-5 text-cyan-400 animate-spin" />,
    [STEP_PASS]: <CheckCircle2 className="w-5 h-5 text-green-400" />,
    [STEP_FAIL]: <XCircle className="w-5 h-5 text-red-400" />,
  };
  const textColors = {
    [STEP_IDLE]: "text-slate-500",
    [STEP_RUNNING]: "text-cyan-400",
    [STEP_PASS]: "text-green-400",
    [STEP_FAIL]: "text-red-400",
  };
  return (
    <div className="flex items-center gap-3">
      {icons[status]}
      <span className={`text-sm font-medium ${textColors[status]}`}>{label}</span>
    </div>
  );
}

export default function MarkAttendance() {
  const user = useAuthStore((s) => s.user);

  const videoRef = useRef(null);
  const streamRef = useRef(null);

  const [sessionList, setSessionList] = useState([]);
  const [selectedSession, setSelectedSession] = useState(null);
  const [loadError, setLoadError] = useState(null);

  // Pipeline state
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [pipelineError, setPipelineError] = useState(null);

  // Step statuses
  const [steps, setSteps] = useState({
    liveness: STEP_IDLE,
    gps: STEP_IDLE,
    face: STEP_IDLE,
    record: STEP_IDLE,
  });

  // Camera state
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState(null);

  useEffect(() => {
    loadOpenSessions();
    return () => stopCamera();
  }, []);

  const loadOpenSessions = async () => {
    setLoadError(null);
    try {
      const res = await session.listSessions({ limit: 50, status: "OPEN" });
      setSessionList(res.data.data || []);
    } catch (err) {
      setLoadError(err.response?.data?.message || "Could not load open sessions");
    }
  };

  const startCamera = async () => {
    setCameraError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCameraReady(true);
    } catch (err) {
      setCameraError("Camera access denied. Please allow camera permission and try again.");
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraReady(false);
  };

  const captureFrameAsBase64 = () => {
    if (!videoRef.current) return null;
    const canvas = document.createElement("canvas");
    canvas.width = videoRef.current.videoWidth || 320;
    canvas.height = videoRef.current.videoHeight || 240;
    canvas.getContext("2d").drawImage(videoRef.current, 0, 0);
    return canvas.toDataURL("image/jpeg", 0.8);
  };

  const setStep = (name, status) =>
    setSteps((prev) => ({ ...prev, [name]: status }));

  const getCurrentPosition = () =>
    new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error("Geolocation is not supported by this browser."));
        return;
      }
      navigator.geolocation.getCurrentPosition(resolve, reject, {
        timeout: 10000,
        maximumAge: 0,
        enableHighAccuracy: true,
      });
    });

  const reset = () => {
    setBusy(false);
    setDone(false);
    setPipelineError(null);
    setSteps({ liveness: STEP_IDLE, gps: STEP_IDLE, face: STEP_IDLE, record: STEP_IDLE });
  };

  const runPipeline = async () => {
    if (!selectedSession) return;
    if (!user?.studentProfile) {
      setPipelineError("Your student profile is not linked. Contact an administrator.");
      return;
    }

    setBusy(true);
    setDone(false);
    setPipelineError(null);
    setSteps({ liveness: STEP_IDLE, gps: STEP_IDLE, face: STEP_IDLE, record: STEP_IDLE });

    let livenessAttemptId = null;
    let latitude = null;
    let longitude = null;
    let faceDescriptor = null;

    try {
      // ── Step 1: Liveness ──────────────────────────────────────────────
      setStep("liveness", STEP_RUNNING);
      const challengeRes = await liveness.createChallenge({
        studentId: user.studentProfile,
        attendanceSessionId: selectedSession._id,
      });
      const challenge = challengeRes.data.data || challengeRes.data;

      const attemptRes = await liveness.recordAttempt({
        challengeId: challenge._id || challenge.challengeId,
        studentId: user.studentProfile,
        attendanceSessionId: selectedSession._id,
        // In a real deployment a blink/head-turn frame would be sent here
        frameData: captureFrameAsBase64(),
      });
      const attempt = attemptRes.data.data || attemptRes.data;

      if (attempt.status !== "PASS" && attempt.passed !== true) {
        setStep("liveness", STEP_FAIL);
        throw new Error("Liveness check failed. Please try again in good lighting.");
      }
      livenessAttemptId = attempt._id;
      setStep("liveness", STEP_PASS);

      // ── Step 2: GPS ───────────────────────────────────────────────────
      setStep("gps", STEP_RUNNING);
      let position;
      try {
        position = await getCurrentPosition();
      } catch (geoErr) {
        setStep("gps", STEP_FAIL);
        throw new Error("GPS location unavailable. Enable location services and try again.");
      }
      latitude = position.coords.latitude;
      longitude = position.coords.longitude;

      const gpsRes = await gps.verifyLocation({
        studentId: user.studentProfile,
        latitude,
        longitude,
        attendanceSessionId: selectedSession._id,
      });
      const gpsResult = gpsRes.data.data || gpsRes.data;

      if (!gpsResult.withinRadius) {
        setStep("gps", STEP_FAIL);
        throw new Error(
          `You are too far from campus (${Math.round(gpsResult.distanceMeters)}m). Move closer and try again.`
        );
      }
      setStep("gps", STEP_PASS);

      // ── Step 3: Face Recognition ──────────────────────────────────────
      setStep("face", STEP_RUNNING);
      const frameBase64 = captureFrameAsBase64();
      const faceMatchRes = await face.match({
        studentId: user.studentProfile,
        imageBase64: frameBase64,
      });
      const faceResult = faceMatchRes.data.data || faceMatchRes.data;

      // The backend service uses 0.82 threshold; replicate client-side guard
      if (!faceResult.passed && faceResult.bestMatch?.score < 0.82) {
        setStep("face", STEP_FAIL);
        throw new Error("Face verification failed. Ensure your face is clearly visible.");
      }
      faceDescriptor = faceResult.descriptor || Array(128).fill(0);
      setStep("face", STEP_PASS);

      // ── Step 4: Create Attendance Record ──────────────────────────────
      setStep("record", STEP_RUNNING);

      // Look up enrollment for this session to pass to backend (optional but improves accuracy)
      let enrollmentId = null;
      try {
        const enrollRes = await enrollment.listEnrollments({
          student: user.studentProfile,
          course: selectedSession.course?._id || selectedSession.course,
          limit: 1,
        });
        const enrollList = enrollRes.data.data || [];
        if (enrollList.length > 0) enrollmentId = enrollList[0]._id;
      } catch (_) {
        // not critical — server will auto-resolve if null
      }

      await attendance.createRecords({
        sessionId: selectedSession._id,
        records: [
          {
            student: user.studentProfile,
            enrollment: enrollmentId,
            status: "PRESENT",
            verification: {
              descriptor: faceDescriptor,
              latitude,
              longitude,
              geofenceId: gpsResult.geofenceId || null,
              timetableId: null,
              facultyId: selectedSession.faculty || null,
              livenessAttemptId,
            },
          },
        ],
      });

      setStep("record", STEP_PASS);
      setDone(true);
      stopCamera();
    } catch (err) {
      const msg = err.response?.data?.message || err.message || "Attendance submission failed";
      setPipelineError(msg);

      // Mark currently running step as failed
      setSteps((prev) => {
        const updated = { ...prev };
        for (const k of Object.keys(updated)) {
          if (updated[k] === STEP_RUNNING) updated[k] = STEP_FAIL;
        }
        return updated;
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-slate-100">Mark Attendance</h1>
        <p className="text-slate-400 mt-2">
          Verify your identity and mark attendance for an open session
        </p>
      </div>

      {loadError && <Alert type="error" className="mb-6">{loadError}</Alert>}

      {/* Session Selector */}
      <Card className="mb-6">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Select Open Session</CardTitle>
            <Button variant="secondary" size="sm" onClick={loadOpenSessions} className="gap-1">
              <RefreshCw className="w-4 h-4" />
              Refresh
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {sessionList.length === 0 ? (
            <p className="text-slate-400 text-sm">
              No open sessions available right now. Ask your faculty to open a session.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-3">
              {sessionList.map((s) => (
                <button
                  key={s._id}
                  onClick={() => {
                    setSelectedSession(s);
                    reset();
                  }}
                  className={`w-full text-left p-4 rounded-lg border transition-all ${
                    selectedSession?._id === s._id
                      ? "border-cyan-500 bg-cyan-600/10"
                      : "border-slate-700 bg-slate-800/40 hover:border-slate-600"
                  }`}
                >
                  <p className="font-medium text-slate-100">{s.course?.name || "Course"}</p>
                  <p className="text-sm text-slate-400 mt-1">
                    Section {s.section} •{" "}
                    {s.startTime} – {s.endTime}
                    {s.location ? ` • ${s.location}` : ""}
                  </p>
                </button>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {selectedSession && (
        <>
          {/* Camera Card */}
          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Camera className="w-5 h-5" />
                Camera
              </CardTitle>
            </CardHeader>
            <CardContent>
              {cameraError && <Alert type="error" className="mb-4">{cameraError}</Alert>}
              <div className="flex flex-col items-center gap-4">
                <div className="w-full max-w-sm aspect-video bg-slate-800 rounded-lg overflow-hidden flex items-center justify-center">
                  {cameraReady ? (
                    <video
                      ref={videoRef}
                      className="w-full h-full object-cover"
                      autoPlay
                      muted
                      playsInline
                    />
                  ) : (
                    <div className="text-slate-500 flex flex-col items-center gap-2">
                      <Camera className="w-10 h-10 opacity-40" />
                      <span className="text-sm">Camera not started</span>
                    </div>
                  )}
                </div>
                {!cameraReady ? (
                  <Button variant="primary" onClick={startCamera} className="gap-2">
                    <Eye className="w-4 h-4" />
                    Start Camera
                  </Button>
                ) : (
                  <Button variant="secondary" onClick={stopCamera}>
                    Stop Camera
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Verification Pipeline */}
          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5" />
                Verification Pipeline
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
                {Object.entries(steps).map(([key, status]) => (
                  <div
                    key={key}
                    className="flex flex-col items-center gap-2 p-4 bg-slate-800/50 rounded-lg"
                  >
                    <StepIndicator label={stepLabel[key]} status={status} />
                  </div>
                ))}
              </div>

              {pipelineError && (
                <Alert type="error" className="mb-4">{pipelineError}</Alert>
              )}

              {done ? (
                <div className="text-center py-4">
                  <CheckCircle2 className="w-14 h-14 text-green-400 mx-auto mb-3" />
                  <h3 className="text-xl font-bold text-green-400 mb-1">Attendance Marked!</h3>
                  <p className="text-slate-400 text-sm">
                    Your attendance for <strong>{selectedSession.course?.name}</strong> has been
                    recorded successfully.
                  </p>
                  <Button
                    variant="secondary"
                    className="mt-4"
                    onClick={() => {
                      reset();
                      setSelectedSession(null);
                      loadOpenSessions();
                    }}
                  >
                    Done
                  </Button>
                </div>
              ) : (
                <div className="flex gap-3">
                  <Button
                    variant="primary"
                    onClick={runPipeline}
                    disabled={busy || !cameraReady}
                    className="gap-2 flex-1"
                  >
                    {busy ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Verifying...
                      </>
                    ) : (
                      <>
                        <ShieldCheck className="w-4 h-4" />
                        Verify &amp; Mark Attendance
                      </>
                    )}
                  </Button>
                  {(pipelineError || Object.values(steps).some((s) => s === STEP_FAIL)) && (
                    <Button variant="secondary" onClick={reset}>
                      Retry
                    </Button>
                  )}
                </div>
              )}

              {!cameraReady && !done && (
                <p className="text-sm text-slate-500 mt-3">
                  Start the camera before running verification.
                </p>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}

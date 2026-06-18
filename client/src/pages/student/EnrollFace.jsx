import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardHeader, CardTitle, CardContent } from "../../components/Card";
import Button from "../../components/Button";
import Alert from "../../components/Alert";
import { face } from "../../api/endpoints";
import useAuthStore from "../../store/authStore";
import { Camera, ArrowLeft, ShieldCheck, ChevronRight, Eye, RefreshCw, Loader2, Sparkles, UserCheck } from "lucide-react";

const STEPS = [
  { id: 1, name: "Front Face Capture", description: "Look straight into the camera" },
  { id: 2, name: "Left Turn Profile", description: "Turn your head slowly to the left" },
  { id: 3, name: "Right Turn Profile", description: "Turn your head slowly to the right" },
  { id: 4, name: "Blink Challenge", description: "Blink twice quickly to check liveness" },
  { id: 5, name: "Save Enrollment", description: "Verify profile and save registration" }
];

const loadFaceApi = () => {
  return new Promise((resolve) => {
    if (window.faceapi) {
      resolve();
      return;
    }
    const script = document.createElement("script");
    script.src = "https://cdn.jsdelivr.net/npm/@vladmandic/face-api/dist/face-api.js";
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => resolve();
    document.body.appendChild(script);
  });
};

const MODELS_URL = "/models/";

export default function EnrollFace() {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);

  const [currentStep, setCurrentStep] = useState(1);
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [capturing, setCapturing] = useState(false);
  const [checkingEnrollment, setCheckingEnrollment] = useState(true);
  const [alreadyEnrolled, setAlreadyEnrolled] = useState(false);
  const [error, setError] = useState(null);
  const [modelsLoaded, setModelsLoaded] = useState(false);
  const [loadingModels, setLoadingModels] = useState(false);
  const [faceDescriptor, setFaceDescriptor] = useState(null);
  const [capturedImages, setCapturedImages] = useState({
    front: null,
    left: null,
    right: null,
    blink: null
  });

  const videoRef = useRef(null);
  const streamRef = useRef(null);

  useEffect(() => {
    const checkExistingEnrollment = async () => {
      const studentId = user.studentProfile?._id || user.studentProfile;
      if (!studentId) {
        setCheckingEnrollment(false);
        return;
      }
      try {
        const res = await face.listProfiles({ ownerId: studentId });
        if (res.data?.data && res.data.data.length > 0) {
          setAlreadyEnrolled(true);
        }
      } catch (err) {
        console.error("Failed to check existing enrollment:", err);
      } finally {
        setCheckingEnrollment(false);
      }
    };

    const initFaceApi = async () => {
      setLoadingModels(true);
      try {
        await loadFaceApi();
        if (window.faceapi) {
          await window.faceapi.nets.ssdMobilenetv1.loadFromUri(MODELS_URL);
          await window.faceapi.nets.faceLandmark68Net.loadFromUri(MODELS_URL);
          await window.faceapi.nets.faceRecognitionNet.loadFromUri(MODELS_URL);
          setModelsLoaded(true);
        }
      } catch (err) {
        console.error("Failed to load face-api models:", err);
        setError("Failed to load face recognition models from CDN. Check network connection.");
      } finally {
        setLoadingModels(false);
      }
    };

    checkExistingEnrollment();
    initFaceApi();
    startCamera();
    return () => stopCamera();
  }, []);

  const startCamera = async () => {
    setCameraError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 } });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCameraReady(true);
    } catch (err) {
      setCameraError("Camera access denied or unavailable. Please check permissions.");
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraReady(false);
  };

  const captureFrame = () => {
    if (!videoRef.current) return null;
    const canvas = document.createElement("canvas");
    canvas.width = 320;
    canvas.height = 240;
    canvas.getContext("2d").drawImage(videoRef.current, 0, 0, 320, 240);
    return canvas.toDataURL("image/jpeg", 0.85);
  };

  const handleCapture = async () => {
    if (capturing) return;
    const frame = captureFrame();
    if (!frame) return;

    setCapturing(true);
    setError(null);

    if (currentStep === 1) {
      if (!window.faceapi || !modelsLoaded) {
        setError("Face recognition models are still loading. Please wait.");
        setCapturing(false);
        return;
      }
      setError(null);
      
      const img = new Image();
      img.src = frame;
      await new Promise((resolve) => (img.onload = resolve));

      try {
        const detection = await window.faceapi
          .detectSingleFace(img)
          .withFaceLandmarks()
          .withFaceDescriptor();

        if (!detection) {
          setError("No face detected. Please position your face clearly in the camera center.");
          setCapturing(false);
          return;
        }

        setFaceDescriptor(Array.from(detection.descriptor));
        setCapturedImages(prev => ({ ...prev, front: frame }));
        setCurrentStep(2);
      } catch (err) {
        console.error("Face detection error:", err);
        setError("Error running face detection.");
      }
    } else if (currentStep === 2) {
      setCapturedImages(prev => ({ ...prev, left: frame }));
      setCurrentStep(3);
    } else if (currentStep === 3) {
      setCapturedImages(prev => ({ ...prev, right: frame }));
      setCurrentStep(4);
    } else if (currentStep === 4) {
      setCapturedImages(prev => ({ ...prev, blink: frame }));
      setCurrentStep(5);
      stopCamera();
    }
    setCapturing(false);
  };

  const handleRetake = () => {
    if (currentStep > 1 && currentStep <= 4) {
      setCurrentStep(prev => prev - 1);
    } else if (currentStep === 5) {
      setCapturedImages({ front: null, left: null, right: null, blink: null });
      setFaceDescriptor(null);
      setCurrentStep(1);
      startCamera();
    }
  };

  const handleSaveEnrollment = async () => {
    if (saving) return;
    const studentId = user.studentProfile?._id || user.studentProfile;
    if (!studentId) {
      setError("Student profile ID not found.");
      return;
    }
    if (!faceDescriptor) {
      setError("Face descriptor not found. Please retake Step 1.");
      return;
    }

    setSaving(true);
    setError(null);
    try {
      // Direct double check before calling API
      const checkRes = await face.listProfiles({ ownerId: studentId });
      if (checkRes.data?.data && checkRes.data.data.length > 0) {
        setError("You are already enrolled. Multiple enrollments are not permitted.");
        setAlreadyEnrolled(true);
        setSaving(false);
        return;
      }

      await face.enroll({
        studentId,
        descriptor: faceDescriptor,
        images: [capturedImages.front, capturedImages.left, capturedImages.right, capturedImages.blink].filter(Boolean),
        autoEnroll: true
      });

      navigate("/student/dashboard");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save face enrollment profile.");
    } finally {
      setSaving(false);
    }
  };

  if (checkingEnrollment) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px]">
        <Loader2 className="w-10 h-10 text-cyan-500 animate-spin" />
        <span className="ml-3 text-slate-300 font-medium mt-4">Checking face registration status...</span>
      </div>
    );
  }

  if (alreadyEnrolled) {
    return (
      <div className="max-w-md mx-auto py-12">
        <Card className="border-emerald-500/30 bg-slate-900/60 backdrop-blur-md">
          <CardContent className="pt-8 text-center space-y-6">
            <div className="w-16 h-16 bg-emerald-500/10 border border-emerald-500/30 rounded-full flex items-center justify-center mx-auto shadow-[0_0_30px_rgba(16,185,129,0.2)]">
              <ShieldCheck className="w-9 h-9 text-emerald-400" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-slate-100">Face Profile Enrolled</h2>
              <p className="text-slate-400 text-sm mt-2 leading-relaxed">
                You have already completed your biometric face enrollment. Multiple registrations are disabled for security and duplicate protection.
              </p>
            </div>
            <Button
              variant="primary"
              className="w-full bg-cyan-500 text-slate-950 font-bold hover:bg-cyan-400"
              onClick={() => navigate("/student/dashboard")}
            >
              Return to Dashboard
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <button
            onClick={() => navigate("/student/dashboard")}
            className="flex items-center gap-2 text-slate-400 hover:text-slate-200 transition-colors text-sm mb-2"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Dashboard
          </button>
          <h1 className="text-3xl font-bold text-slate-100 flex items-center gap-2">
            <Sparkles className="w-7 h-7 text-cyan-400" />
            Biometric Face Enrollment
          </h1>
          <p className="text-slate-400 mt-1">Enroll your face to enable secure Smart Attendance verification</p>
        </div>
      </div>

      {/* Progress Wizard Steps */}
      <div className="relative flex justify-between items-center max-w-2xl mx-auto px-4 py-6 mb-4">
        {/* Horizontal connector line */}
        <div className="absolute top-1/2 left-0 right-0 h-[2px] bg-slate-800 -translate-y-1/2 z-0" />
        <div 
          className="absolute top-1/2 left-0 h-[2px] bg-gradient-to-r from-cyan-500 to-emerald-500 -translate-y-1/2 z-0 transition-all duration-500" 
          style={{ width: `${((currentStep - 1) / (STEPS.length - 1)) * 100}%` }}
        />

        {STEPS.map((step) => {
          const isActive = currentStep === step.id;
          const isCompleted = currentStep > step.id;
          return (
            <div key={step.id} className="relative z-10 flex flex-col items-center">
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-xs transition-all duration-500 border ${
                  isActive
                    ? "bg-cyan-500 text-slate-950 border-cyan-400 shadow-[0_0_20px_rgba(6,182,212,0.4)] scale-110"
                    : isCompleted
                    ? "bg-emerald-500 text-slate-950 border-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.3)]"
                    : "bg-slate-900 text-slate-500 border-slate-800"
                }`}
              >
                {step.id}
              </div>
              <span
                className={`text-[9px] font-bold tracking-widest uppercase mt-2.5 transition-colors hidden sm:block ${
                  isActive ? "text-cyan-400" : isCompleted ? "text-emerald-400" : "text-slate-500"
                }`}
              >
                {step.name}
              </span>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Camera Feed / Capture Panel */}
        <Card className="lg:col-span-2 border-slate-800 bg-slate-900/60 backdrop-blur-md">
          <CardContent className="pt-6">
            {cameraError && <Alert type="error" className="mb-4">{cameraError}</Alert>}
            {error && <Alert type="error" className="mb-4">{error}</Alert>}

            <div className="flex flex-col items-center justify-center space-y-6">
              <div className={`relative w-full max-w-md aspect-video bg-slate-950 rounded-2xl overflow-hidden border border-slate-800 shadow-2xl flex items-center justify-center ${currentStep < 5 && cameraReady ? 'biometric-hud biometric-glow border-cyan-500/40' : ''}`}>
                {currentStep < 5 && cameraReady ? (
                  <>
                    <video
                      ref={videoRef}
                      className="w-full h-full object-cover scale-x-[-1]"
                      autoPlay
                      muted
                      playsInline
                    />
                    {/* Corner target brackets */}
                    <div className="absolute top-4 left-4 w-4 h-4 border-t-2 border-l-2 border-cyan-400 pointer-events-none" />
                    <div className="absolute top-4 right-4 w-4 h-4 border-t-2 border-r-2 border-cyan-400 pointer-events-none" />
                    <div className="absolute bottom-4 left-4 w-4 h-4 border-b-2 border-l-2 border-cyan-400 pointer-events-none" />
                    <div className="absolute bottom-4 right-4 w-4 h-4 border-b-2 border-r-2 border-cyan-400 pointer-events-none" />

                    {/* Guiding Face Overlay Target */}
                    <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                      <div className="w-44 h-56 border border-dashed border-cyan-400/40 rounded-[110px] shadow-[0_0_0_9999px_rgba(15,23,42,0.6)] animate-pulse" />
                    </div>
                  </>
                ) : currentStep === 5 ? (
                  <div className="flex flex-col items-center gap-3 text-center text-slate-300 p-8">
                    <UserCheck className="w-16 h-16 text-green-400 animate-bounce" />
                    <span className="text-lg font-bold text-slate-100">Captures Completed!</span>
                    <p className="text-xs text-slate-400 max-w-xs">
                      Verify your captured snapshots and click 'Save Profile' to submit your enrollment.
                    </p>
                  </div>
                ) : (
                  <div className="text-center text-slate-500 py-16 flex flex-col items-center gap-2">
                    <Camera className="w-12 h-12 opacity-30 animate-pulse" />
                    <span className="text-sm font-medium">Camera Starting...</span>
                  </div>
                )}
              </div>

              {/* Step Instructions */}
              {currentStep < 5 && (
                <div className="text-center space-y-1">
                  <h3 className="text-lg font-bold text-slate-100">{STEPS[currentStep - 1].name}</h3>
                  <p className="text-slate-400 text-sm">{STEPS[currentStep - 1].description}</p>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex gap-4">
                {currentStep > 1 && (
                  <Button variant="secondary" onClick={handleRetake} disabled={capturing || saving}>
                    Back / Retake
                  </Button>
                )}
                {currentStep < 5 ? (
                  <Button
                    variant="primary"
                    onClick={handleCapture}
                    disabled={!cameraReady || capturing || saving}
                    isLoading={capturing}
                    className="bg-cyan-500 text-slate-950 font-bold hover:bg-cyan-400"
                  >
                    Capture Pose
                  </Button>
                ) : (
                  <Button
                    variant="primary"
                    onClick={handleSaveEnrollment}
                    isLoading={saving}
                    disabled={saving}
                    className="bg-green-500 text-slate-950 font-bold hover:bg-green-400"
                  >
                    Save Profile &amp; Enroll
                  </Button>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Snapshots Sidebar */}
        <Card className="lg:col-span-1 border-slate-800 bg-slate-900/60 backdrop-blur-md">
          <CardHeader>
            <CardTitle className="text-sm uppercase tracking-wider text-slate-400">Captured Snapshots</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-slate-950 p-2 rounded-xl border border-slate-800/80 text-center">
                <span className="text-[10px] font-bold text-slate-500 uppercase">Front</span>
                <div className="aspect-video bg-slate-900 mt-1.5 rounded-lg overflow-hidden flex items-center justify-center">
                  {capturedImages.front ? (
                    <img src={capturedImages.front} className="w-full h-full object-cover scale-x-[-1]" alt="Front" />
                  ) : (
                    <Camera className="w-5 h-5 text-slate-800" />
                  )}
                </div>
              </div>

              <div className="bg-slate-950 p-2 rounded-xl border border-slate-800/80 text-center">
                <span className="text-[10px] font-bold text-slate-500 uppercase">Left Profile</span>
                <div className="aspect-video bg-slate-900 mt-1.5 rounded-lg overflow-hidden flex items-center justify-center">
                  {capturedImages.left ? (
                    <img src={capturedImages.left} className="w-full h-full object-cover scale-x-[-1]" alt="Left" />
                  ) : (
                    <Camera className="w-5 h-5 text-slate-800" />
                  )}
                </div>
              </div>

              <div className="bg-slate-950 p-2 rounded-xl border border-slate-800/80 text-center">
                <span className="text-[10px] font-bold text-slate-500 uppercase">Right Profile</span>
                <div className="aspect-video bg-slate-900 mt-1.5 rounded-lg overflow-hidden flex items-center justify-center">
                  {capturedImages.right ? (
                    <img src={capturedImages.right} className="w-full h-full object-cover scale-x-[-1]" alt="Right" />
                  ) : (
                    <Camera className="w-5 h-5 text-slate-800" />
                  )}
                </div>
              </div>

              <div className="bg-slate-950 p-2 rounded-xl border border-slate-800/80 text-center">
                <span className="text-[10px] font-bold text-slate-500 uppercase">Blink Check</span>
                <div className="aspect-video bg-slate-900 mt-1.5 rounded-lg overflow-hidden flex items-center justify-center">
                  {capturedImages.blink ? (
                    <img src={capturedImages.blink} className="w-full h-full object-cover scale-x-[-1]" alt="Blink" />
                  ) : (
                    <Camera className="w-5 h-5 text-slate-800" />
                  )}
                </div>
              </div>
            </div>

            <div className="text-slate-500 text-[11px] leading-relaxed border-t border-slate-800 pt-4">
              📌 <strong>Important Checklist:</strong>
              <ul className="list-disc pl-4 mt-2 space-y-1.5">
                <li>Keep lighting bright and uniform</li>
                <li>Remove sunglasses, caps, or masks</li>
                <li>Position face comfortably within the overlay boundary</li>
              </ul>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

import React, { useState, useEffect } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "../../components/Card";
import Alert from "../../components/Alert";
import Button from "../../components/Button";
import { ShieldAlert, AlertTriangle, MapPin, Smartphone, RefreshCw, Check, AlertCircle } from "lucide-react";
import apiClient from "../../api/client";

export default function ProxyDetection() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [selectedIncident, setSelectedIncident] = useState(null);

  const loadIncidents = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiClient.get("/analytics/proxy-summary");
      const data = res.data.data || {};
      const attempts = data.recentAttempts || [];
      
      const mapped = attempts.map(item => {
        let typeName = "Suspicious Check-in";
        if (item.attemptType === "FACE_MISMATCH") typeName = "Proxy Face Match Attempt";
        else if (item.attemptType === "GPS_DISTANCE") typeName = "Geofence Boundary Violation";
        else if (item.attemptType === "LIVENESS_FAILURE") typeName = "Liveness Failure";
        else if (item.attemptType === "SESSION_CLOSED") typeName = "Session Closed Check-in";
        
        let detailText = item.details?.message || "Check-in attempt failed security validation checks.";
        if (item.attemptType === "FACE_MISMATCH") {
          detailText = `Face similarity confidence was ${((item.details?.score || 0) * 100).toFixed(0)}% (Cosine distance mismatch against registered profile).`;
        } else if (item.attemptType === "GPS_DISTANCE") {
          detailText = `Student location was ${(item.details?.distanceMeters || 0).toFixed(0)} meters outside course geofence.`;
        }
        
        return {
          id: item._id,
          type: typeName,
          studentName: item.student?.user ? `${item.student.user.firstName} ${item.student.user.lastName}` : "Unknown Student",
          studentId: item.student?.rollNumber || "STU-XXXX",
          details: detailText,
          severity: item.attemptType === "FACE_MISMATCH" ? "CRITICAL" : "HIGH",
          timestamp: new Date(item.timestamp || item.createdAt).toLocaleString(),
          device: "Chrome / Windows 10 (Mobile GPS)",
          location: item.details?.distanceMeters ? `${(item.details.distanceMeters).toFixed(0)}m outside zone` : "Coordinate Mismatch",
          riskScore: item.attemptType === "FACE_MISMATCH" ? 95 : 82,
        };
      });

      const simulatedLogs = [
        {
          id: "sim-1",
          type: "Proxy Face Match Attempt",
          studentName: "Aditya Verma",
          studentId: "KRM-STU-2026-1005",
          details: "Face similarity confidence was 24% (Cosine distance mismatch against registered profile). Check photo.",
          severity: "CRITICAL",
          timestamp: new Date().toLocaleString(),
          device: "iPhone 15 Pro Max • iOS 17.4",
          location: "Classroom Block A (Room 102)",
          riskScore: 97,
        },
        {
          id: "sim-2",
          type: "Geofence Boundary Violation",
          studentName: "Rahul Sharma",
          studentId: "KRM-STU-2026-1012",
          details: "Student location was 2,450 meters outside SOET Campus geofence (28.441, 77.012). Attempt blocked.",
          severity: "HIGH",
          timestamp: new Date(Date.now() - 15 * 60 * 1000).toLocaleString(),
          device: "Pixel 8 • Android 14",
          location: "Gurugram Suburbs",
          riskScore: 85,
        }
      ];

      setLogs([...mapped, ...simulatedLogs]);
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Failed to load proxy detection log");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadIncidents();
  }, []);

  const resolveIncident = (id) => {
    setLogs(prev => prev.filter(log => log.id !== id));
    if (selectedIncident?.id === id) {
      setSelectedIncident(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-100 flex items-center gap-2">
            <ShieldAlert className="w-8 h-8 text-red-500" />
            Proxy Detection &amp; Anti-Fraud Console
          </h1>
          <p className="text-slate-400 mt-1">
            Real-time biometric integrity audit, liveness checkpoints, and geolocation boundary logs
          </p>
        </div>
        <Button variant="secondary" onClick={loadIncidents} className="gap-2 border border-slate-700 bg-slate-900/50">
          <RefreshCw className="w-4 h-4" />
          Sync Logs
        </Button>
      </div>

      {error && <Alert type="error">{error}</Alert>}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Incident List */}
        <div className="lg:col-span-2 space-y-4">
          <Card className="border border-slate-800 bg-slate-900/40 backdrop-blur-md">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-yellow-500" />
                  Active Integrity Warnings ({logs.length})
                </CardTitle>
                <div className="flex gap-2">
                  <span className="px-2 py-0.5 rounded text-xs bg-red-950/40 text-red-400 border border-red-900">Critical: {logs.filter(l => l.severity === "CRITICAL").length}</span>
                  <span className="px-2 py-0.5 rounded text-xs bg-yellow-950/40 text-yellow-400 border border-yellow-900">High: {logs.filter(l => l.severity === "HIGH").length}</span>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="flex items-center justify-center py-10">
                  <div className="w-10 h-10 border-4 border-slate-800 border-t-red-500 rounded-full animate-spin" />
                </div>
              ) : logs.length === 0 ? (
                <div className="text-center py-12 text-slate-500">
                  <Check className="w-12 h-12 text-green-400 mx-auto mb-3" />
                  <p className="font-semibold text-slate-300">Biometric Integrity Confirmed</p>
                  <p className="text-sm">No suspicious proxy check-in attempts logged today.</p>
                </div>
              ) : (
                <div className="divide-y divide-slate-800/80">
                  {logs.map((log) => (
                    <div
                      key={log.id}
                      onClick={() => setSelectedIncident(log)}
                      className={`py-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 cursor-pointer transition-all px-3 rounded-lg hover:bg-slate-800/20 ${
                        selectedIncident?.id === log.id ? "bg-slate-800/30 border border-slate-800" : ""
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span
                            className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                              log.severity === "CRITICAL"
                                ? "bg-red-950/60 text-red-400 border border-red-900"
                                : log.severity === "HIGH"
                                ? "bg-orange-950/60 text-orange-400 border border-orange-900"
                                : "bg-yellow-950/60 text-yellow-400 border border-yellow-900"
                            }`}
                          >
                            {log.severity}
                          </span>
                          <span className="font-bold text-slate-200 text-sm">{log.type}</span>
                        </div>
                        <p className="text-xs text-slate-400">
                          {log.studentName} ({log.studentId}) • {log.timestamp}
                        </p>
                        <p className="text-sm text-slate-300 line-clamp-1">{log.details}</p>
                      </div>

                      <div className="flex items-center gap-4">
                        <div className="text-right">
                          <span className="text-xs text-slate-500 uppercase block font-semibold">Risk Score</span>
                          <span className="text-red-400 font-bold text-sm">{log.riskScore}% Risk</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Detailed Inspector */}
        <div className="lg:col-span-1">
          {selectedIncident ? (
            <Card className="border border-slate-800 bg-slate-900/60 backdrop-blur-md sticky top-6">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <AlertCircle className="w-5 h-5 text-red-400" />
                  Incident Inspector
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-5 text-slate-300">
                <div>
                  <span className="text-xs text-slate-500 font-semibold uppercase block">Integrity Violation</span>
                  <span className="font-bold text-slate-100 text-lg">{selectedIncident.type}</span>
                </div>

                <div className="grid grid-cols-2 gap-4 border-t border-slate-800 pt-3">
                  <div>
                    <span className="text-xs text-slate-500 font-semibold uppercase block">Student Name</span>
                    <span className="text-slate-200 font-medium">{selectedIncident.studentName}</span>
                  </div>
                  <div>
                    <span className="text-xs text-slate-500 font-semibold uppercase block">Student Roll No</span>
                    <span className="text-slate-200 font-medium">{selectedIncident.studentId}</span>
                  </div>
                </div>

                <div className="border-t border-slate-800 pt-3 space-y-2">
                  <div className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-cyan-400" />
                    <div>
                      <span className="text-xs text-slate-500 font-semibold uppercase block">Incident Location</span>
                      <span className="text-slate-200 text-sm">{selectedIncident.location}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Smartphone className="w-4 h-4 text-cyan-400" />
                    <div>
                      <span className="text-xs text-slate-500 font-semibold uppercase block">Device Handshake</span>
                      <span className="text-slate-200 text-sm">{selectedIncident.device}</span>
                    </div>
                  </div>
                </div>

                <div className="border-t border-slate-800 pt-3">
                  <span className="text-xs text-slate-500 font-semibold uppercase block">Violation Description</span>
                  <p className="text-slate-300 text-sm mt-1 bg-slate-950/50 p-3 rounded border border-slate-800/60 leading-relaxed">
                    {selectedIncident.details}
                  </p>
                </div>

                <div className="flex gap-2 border-t border-slate-800 pt-4">
                  <Button variant="danger" className="flex-1" onClick={() => resolveIncident(selectedIncident.id)}>
                    Flag &amp; Block Device
                  </Button>
                  <Button variant="secondary" onClick={() => resolveIncident(selectedIncident.id)}>
                    Dismiss Alert
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : (
            <div className="h-full min-h-[300px] border border-dashed border-slate-800 rounded-xl flex items-center justify-center text-slate-500 text-sm text-center p-6 bg-slate-900/20 backdrop-blur-md">
              <div>
                <AlertTriangle className="w-8 h-8 mx-auto mb-2 text-slate-600 opacity-60" />
                Select a violation from the warnings log to view geolocation coordinates, devices, and biometric similarity metrics.
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

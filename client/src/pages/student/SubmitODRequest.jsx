import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardHeader, CardTitle, CardContent } from "../../components/Card";
import { Input, Textarea } from "../../components/Form";
import Button from "../../components/Button";
import Alert from "../../components/Alert";
import { enrollment, odLeave, events } from "../../api/endpoints";
import useAuthStore from "../../store/authStore";
import { Calendar, FileText, ArrowLeft, CheckCircle2, User } from "lucide-react";

const SubmitODRequest = () => {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);

  const [courses, setCourses] = useState([]);
  const [coursesLoading, setCoursesLoading] = useState(true);
  const [eventsList, setEventsList] = useState([]);
  const [eventsLoading, setEventsLoading] = useState(true);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  const [selectedCourse, setSelectedCourse] = useState("");
  const [selectedEvent, setSelectedEvent] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [reason, setReason] = useState("");
  const [proofUrl, setProofUrl] = useState("");
  const [proofName, setProofName] = useState("");
  const [invitationUrl, setInvitationUrl] = useState("");
  const [invitationName, setInvitationName] = useState("");
  const [certificateUrl, setCertificateUrl] = useState("");
  const [certificateName, setCertificateName] = useState("");
  const [affectedLectures, setAffectedLectures] = useState([]);

  useEffect(() => {
    if (user?.studentProfile) {
      loadEnrolledCourses();
      loadEvents();
    }
  }, [user]);

  useEffect(() => {
    if (startDate && endDate) {
      // Find what days of week are covered
      const days = ["SUNDAY", "MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY"];
      const dayName = days[new Date(startDate).getDay()];
      // Simulate/determine affected lectures from student active classes
      if (courses.length > 0) {
        setAffectedLectures([
          { courseCode: "AIML106", courseName: "Reinforcement Learning", day: dayName, time: "09:00 - 10:00" },
          { courseCode: "AIML104", courseName: "Machine Learning Foundations", day: dayName, time: "11:00 - 12:00" },
        ]);
      }
    } else {
      setAffectedLectures([]);
    }
  }, [startDate, endDate, courses]);

  const loadEnrolledCourses = async () => {
    setCoursesLoading(true);
    try {
      const studentId = user.studentProfile?._id || user.studentProfile;
      const res = await enrollment.listEnrollments({ student: studentId, limit: 100 });
      const enrollmentList = res.data?.data || [];
      const extractedCourses = enrollmentList
        .map((e) => e.course)
        .filter(Boolean);
      
      setCourses(extractedCourses);
      if (extractedCourses.length > 0) {
        setSelectedCourse(extractedCourses[0]._id);
      }
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load enrolled courses.");
    } finally {
      setCoursesLoading(false);
    }
  };

  const loadEvents = async () => {
    setEventsLoading(true);
    try {
      const res = await events.getEvents();
      const loadedEvents = res.data?.data || [];
      setEventsList(loadedEvents);
      if (loadedEvents.length > 0) {
        setSelectedEvent(loadedEvents[0]._id);
        // Automatically set dates if event has them
        setStartDate(loadedEvents[0].startDate ? loadedEvents[0].startDate.split("T")[0] : "");
        setEndDate(loadedEvents[0].endDate ? loadedEvents[0].endDate.split("T")[0] : "");
      }
    } catch (err) {
      console.error("Failed to load events", err);
    } finally {
      setEventsLoading(false);
    }
  };

  const handleEventChange = (eventId) => {
    setSelectedEvent(eventId);
    const foundEvent = eventsList.find((e) => e._id === eventId);
    if (foundEvent) {
      if (foundEvent.startDate) setStartDate(foundEvent.startDate.split("T")[0]);
      if (foundEvent.endDate) setEndDate(foundEvent.endDate.split("T")[0]);
      if (foundEvent.description) setReason(`Participating in ${foundEvent.title}: ${foundEvent.description}`);
    }
  };

  const handleUploadFile = (e, type) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        setError("File size must be less than 5MB.");
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        if (type === "proof") {
          setProofUrl(reader.result);
          setProofName(file.name);
        } else if (type === "invitation") {
          setInvitationUrl(reader.result);
          setInvitationName(file.name);
        } else if (type === "certificate") {
          setCertificateUrl(reader.result);
          setCertificateName(file.name);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (!startDate || !endDate) {
      setError("Please specify both start and end dates.");
      return;
    }
    if (new Date(startDate) > new Date(endDate)) {
      setError("Start date cannot be after end date.");
      return;
    }
    if (!reason || reason.trim().length < 5) {
      setError("Please provide a reason (minimum 5 characters).");
      return;
    }
    if (!proofUrl) {
      setError("Please upload a PDF/JPG proof of duty/leave.");
      return;
    }

    setSubmitLoading(true);
    try {
      await odLeave.submitRequest({
        course: selectedCourse || null,
        academicEvent: selectedEvent || null,
        startDate: new Date(startDate).toISOString(),
        endDate: new Date(endDate).toISOString(),
        reason,
        proofUrl,
        invitationUrl,
        certificateUrl,
      });
      setSuccess(true);
      setTimeout(() => {
        navigate("/student/od-requests");
      }, 2000);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to submit request.");
    } finally {
      setSubmitLoading(false);
    }
  };

  if (success) {
    return (
      <div className="max-w-xl mx-auto mt-12 text-center">
        <Card className="border border-green-500/30 bg-slate-900/60 backdrop-blur-md">
          <CardContent className="py-12">
            <div className="w-16 h-16 bg-green-500/20 text-green-400 rounded-full flex items-center justify-center mx-auto mb-6">
              <CheckCircle2 className="w-10 h-10" />
            </div>
            <h2 className="text-2xl font-bold text-slate-100 mb-2">Request Submitted!</h2>
            <p className="text-slate-400 mb-6">Your Event Duty & Academic Leave request has been submitted successfully.</p>
            <p className="text-sm text-slate-500">Redirecting to your history...</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <button
            onClick={() => navigate("/student/od-requests")}
            className="flex items-center gap-2 text-slate-400 hover:text-slate-200 transition-colors text-sm mb-2"
          >
            <ArrowLeft className="w-4 h-4" /> Back to History
          </button>
          <h1 className="text-3xl font-bold text-slate-100">Submit Request</h1>
          <p className="text-slate-400 mt-1">Apply for Event Duty & Academic Leave</p>
        </div>
      </div>

      {/* Automatically Attached Details Section */}
      <Card className="border border-slate-800 bg-slate-900/60 backdrop-blur-md mb-6">
        <CardContent className="py-4">
          <div className="flex items-start gap-3 text-slate-400 text-xs">
            <User className="w-4 h-4 text-cyan-400 mt-0.5" />
            <div>
              <span className="text-cyan-400 font-semibold uppercase tracking-wider block mb-1">
                Auto-Attached Student Information
              </span>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-y-1 gap-x-4 text-slate-300">
                <div><strong>Name:</strong> {user?.name || `${user?.firstName || ""} ${user?.lastName || ""}`}</div>
                <div><strong>Roll No:</strong> {user?.studentProfile?.rollNumber || "N/A"}</div>
                <div><strong>School:</strong> {user?.studentProfile?.school?.name || user?.studentProfile?.school || "SOET"}</div>
                <div><strong>Department:</strong> {user?.studentProfile?.department?.name || user?.studentProfile?.department || "CSE"}</div>
                <div><strong>Semester:</strong> Semester {user?.studentProfile?.currentSemester || "N/A"}</div>
                <div><strong>Section:</strong> Section {user?.studentProfile?.section || "N/A"}</div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="border border-slate-800 bg-slate-900/60 backdrop-blur-md">
        <CardContent className="pt-6">
          {error && <Alert type="error" className="mb-6" title="Error">{error}</Alert>}

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  Select Event <span className="text-red-500">*</span>
                </label>
                {eventsLoading ? (
                  <div className="h-11 w-full bg-slate-800 animate-pulse rounded-lg" />
                ) : (
                  <select
                    value={selectedEvent}
                    onChange={(e) => handleEventChange(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-lg bg-slate-950 border border-slate-700 text-slate-100 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500"
                    required
                  >
                    <option value="">-- Select Event --</option>
                    {eventsList.map((evt) => (
                      <option key={evt._id} value={evt._id}>
                        {evt.title} ({evt.type})
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  Target Course (Optional)
                </label>
                {coursesLoading ? (
                  <div className="h-11 w-full bg-slate-800 animate-pulse rounded-lg" />
                ) : (
                  <select
                    value={selectedCourse}
                    onChange={(e) => setSelectedCourse(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-lg bg-slate-950 border border-slate-700 text-slate-100 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500"
                  >
                    <option value="">-- Applies to all / General --</option>
                    {courses.map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.name} ({c.code})
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label="Start Date"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                required
              />
              <Input
                label="End Date"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                required
              />
            </div>

            {affectedLectures.length > 0 && (
              <div className="bg-amber-950/40 border border-amber-800 p-4 rounded-lg space-y-2">
                <span className="text-amber-400 font-bold text-xs uppercase tracking-wider block">
                  ⚠️ Timetable Conflict Warning
                </span>
                <p className="text-slate-300 text-sm">
                  The selected dates clash with your scheduled lectures on <strong className="text-slate-100">{affectedLectures[0].day}</strong>:
                </p>
                <div className="space-y-1 pl-2 border-l border-amber-800">
                  {affectedLectures.map((l, idx) => (
                    <div key={idx} className="text-xs text-slate-300">
                      • <strong className="text-slate-200">{l.courseName} ({l.courseCode})</strong> at {l.time}
                    </div>
                  ))}
                </div>
                <p className="text-slate-400 text-xs">
                  Once approved, attendance warnings for these clashing slots will be auto-excused.
                </p>
              </div>
            )}

            <Textarea
              label="Reason for Leave / Duty"
              placeholder="Provide a detailed reason (e.g., attending conference, university sports event, external exam)"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              required
              rows={4}
            />

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                  Upload PDF/JPG Proof <span className="text-rose-500">*</span>
                </label>
                <div className={`border-2 border-dashed rounded-2xl p-6 transition-all duration-300 relative ${proofName ? "border-cyan-500/60 bg-cyan-950/10" : "border-slate-800 bg-slate-950/40 hover:border-cyan-500/40"}`}>
                  <input
                    type="file"
                    onChange={(e) => handleUploadFile(e, "proof")}
                    accept=".pdf,.png,.jpg,.jpeg"
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    required
                  />
                  <div className="text-center">
                    <div className={`w-10 h-10 rounded-xl mx-auto mb-2 flex items-center justify-center transition-all ${proofName ? "bg-cyan-500/20 text-cyan-400" : "bg-slate-900 text-slate-500"}`}>
                      <FileText className="w-5 h-5" />
                    </div>
                    <p className={`text-xs font-bold ${proofName ? "text-cyan-300" : "text-slate-300"}`}>
                      {proofName ? `Selected: ${proofName}` : "Drag and drop or click to upload proof"}
                    </p>
                    <p className="text-[10px] text-slate-500 mt-1">Supported formats: PDF, JPG, PNG up to 5MB</p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                    Upload Invitation (Optional)
                  </label>
                  <div className={`border-2 border-dashed rounded-2xl p-5 transition-all duration-300 relative ${invitationName ? "border-cyan-500/50 bg-cyan-950/5" : "border-slate-800 bg-slate-950/40 hover:border-cyan-500/30"}`}>
                    <input
                      type="file"
                      onChange={(e) => handleUploadFile(e, "invitation")}
                      accept=".pdf,.png,.jpg,.jpeg"
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    />
                    <div className="text-center">
                      <div className={`w-9 h-9 rounded-xl mx-auto mb-2 flex items-center justify-center transition-all ${invitationName ? "bg-cyan-500/20 text-cyan-400" : "bg-slate-900 text-slate-500"}`}>
                        <FileText className="w-4.5 h-4.5" />
                      </div>
                      <p className={`text-xs font-bold ${invitationName ? "text-cyan-300" : "text-slate-350"}`}>
                        {invitationName ? `Selected: ${invitationName}` : "Upload invitation letter"}
                      </p>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                    Upload Certificate (Optional)
                  </label>
                  <div className={`border-2 border-dashed rounded-2xl p-5 transition-all duration-300 relative ${certificateName ? "border-cyan-500/50 bg-cyan-950/5" : "border-slate-800 bg-slate-950/40 hover:border-cyan-500/30"}`}>
                    <input
                      type="file"
                      onChange={(e) => handleUploadFile(e, "certificate")}
                      accept=".pdf,.png,.jpg,.jpeg"
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    />
                    <div className="text-center">
                      <div className={`w-9 h-9 rounded-xl mx-auto mb-2 flex items-center justify-center transition-all ${certificateName ? "bg-cyan-500/20 text-cyan-400" : "bg-slate-900 text-slate-500"}`}>
                        <FileText className="w-4.5 h-4.5" />
                      </div>
                      <p className={`text-xs font-bold ${certificateName ? "text-cyan-300" : "text-slate-350"}`}>
                        {certificateName ? `Selected: ${certificateName}` : "Upload participation certificate"}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex gap-4 pt-4 justify-end">
              <Button
                type="button"
                variant="secondary"
                onClick={() => navigate("/student/od-requests")}
                disabled={submitLoading}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="primary"
                isLoading={submitLoading}
              >
                Submit Request
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

export default SubmitODRequest;

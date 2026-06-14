import React, { useEffect, useState } from "react";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
} from "../../components/Card";
import Button from "../../components/Button";
import { Input } from "../../components/Form";
import Alert from "../../components/Alert";
import { session, course, academicTerm, faculty } from "../../api/endpoints";
import useAuthStore from "../../store/authStore";
import { Plus, Clock, Users, MapPin, CheckCircle, XCircle, Calendar } from "lucide-react";

const SESSION_TYPES = ["LECTURE", "TUTORIAL", "PRACTICAL", "EXAM", "OTHER"];
const MODES = ["IN_PERSON", "ONLINE", "HYBRID"];

const statusBadge = (status) => {
  const map = {
    OPEN: "bg-green-600/20 text-green-400 border border-green-600/30",
    SCHEDULED: "bg-blue-600/20 text-blue-400 border border-blue-600/30",
    CLOSED: "bg-slate-700/50 text-slate-400",
    CANCELLED: "bg-red-600/20 text-red-400 border border-red-600/30",
    DRAFT: "bg-yellow-600/20 text-yellow-400 border border-yellow-600/30",
  };
  return map[status] || "bg-slate-700/50 text-slate-400";
};

const SessionsPage = () => {
  const user = useAuthStore((s) => s.user);

  // List state
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionError, setActionError] = useState(null);

  // Lookup data for form
  const [courses, setCourses] = useState([]);
  const [terms, setTerms] = useState([]);
  const [facultyProfile, setFacultyProfile] = useState(null);

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formSuccess, setFormSuccess] = useState(false);
  const [formError, setFormError] = useState(null);

  // Form fields
  const [formCourse, setFormCourse] = useState("");
  const [formTerm, setFormTerm] = useState("");
  const [formSection, setFormSection] = useState("");
  const [formDate, setFormDate] = useState("");
  const [formStart, setFormStart] = useState("09:00");
  const [formEnd, setFormEnd] = useState("10:00");
  const [formType, setFormType] = useState("LECTURE");
  const [formMode, setFormMode] = useState("IN_PERSON");
  const [formLocation, setFormLocation] = useState("");
  const [formMeetingUrl, setFormMeetingUrl] = useState("");
  const [formNotes, setFormNotes] = useState("");

  useEffect(() => {
    loadAll();
  }, []);

  const loadAll = async () => {
    setLoading(true);
    setError(null);
    try {
      const [sessRes, coursesRes, termsRes] = await Promise.all([
        session.listSessions({ limit: 100 }),
        course.listCourses({ limit: 100 }),
        academicTerm.listAcademicTerms({ limit: 20 }),
      ]);
      setSessions(sessRes.data.data || []);
      setCourses(coursesRes.data.data || []);
      const termsList = termsRes.data.data || [];
      setTerms(termsList);

      // Pre-select first active term if available
      const activeTerm = termsList.find((t) => t.status === "ACTIVE") || termsList[0];
      if (activeTerm) setFormTerm(activeTerm._id);
      if (coursesRes.data.data?.[0]) setFormCourse(coursesRes.data.data[0]._id);

      // Load faculty profile to get department
      if (user?.facultyProfile) {
        const facId = typeof user.facultyProfile === "object" && user.facultyProfile !== null ? user.facultyProfile._id : user.facultyProfile;
        const facRes = await faculty.getFaculty(facId);
        setFacultyProfile(facRes.data.data || facRes.data);
      }
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load data");
    } finally {
      setLoading(false);
    }
  };

  const loadSessions = async () => {
    setLoading(true);
    try {
      const res = await session.listSessions({ limit: 100 });
      setSessions(res.data.data || []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to refresh sessions");
    } finally {
      setLoading(false);
    }
  };

  const openModal = () => {
    setFormError(null);
    setFormSuccess(false);
    setIsModalOpen(true);
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setFormError(null);

    if (!formCourse || !formTerm || !formSection.trim() || !formDate || !formStart || !formEnd) {
      setFormError("Course, term, section, date, start and end time are all required.");
      return;
    }
    if (!facultyProfile) {
      setFormError("Your faculty profile could not be loaded. Please contact an administrator.");
      return;
    }
    if (formStart >= formEnd) {
      setFormError("End time must be after start time.");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        course: formCourse,
        academicTerm: formTerm,
        faculty: facultyProfile._id || user.facultyProfile,
        department: facultyProfile.department?._id || facultyProfile.department,
        section: formSection.toUpperCase(),
        sessionDate: formDate,
        startTime: formStart,
        endTime: formEnd,
        sessionType: formType,
        mode: formMode,
        location: formLocation,
        meetingUrl: formMeetingUrl,
        notes: formNotes,
      };

      await session.createSession(payload);
      setFormSuccess(true);
      setIsModalOpen(false);
      loadSessions();
    } catch (err) {
      setFormError(err.response?.data?.message || "Failed to create session");
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpen = async (id) => {
    setActionError(null);
    try {
      await session.openSession(id);
      loadSessions();
    } catch (err) {
      setActionError(err.response?.data?.message || "Failed to open session");
    }
  };

  const handleClose = async (id) => {
    setActionError(null);
    try {
      await session.closeSession(id);
      loadSessions();
    } catch (err) {
      setActionError(err.response?.data?.message || "Failed to close session");
    }
  };

  const handleCancel = async (id) => {
    if (!window.confirm("Cancel this session?")) return;
    setActionError(null);
    try {
      await session.cancelSession(id);
      loadSessions();
    } catch (err) {
      setActionError(err.response?.data?.message || "Failed to cancel session");
    }
  };

  return (
    <div>
      {/* Header */}
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-100">Attendance Sessions</h1>
          <p className="text-slate-400 mt-2">Create and manage your class sessions</p>
        </div>
        <Button variant="primary" onClick={openModal} className="gap-2">
          <Plus className="w-5 h-5" />
          Create Session
        </Button>
      </div>

      {/* Banners */}
      {error && <Alert type="error" className="mb-6">{error}</Alert>}
      {actionError && <Alert type="error" className="mb-6">{actionError}</Alert>}
      {formSuccess && (
        <Alert type="success" className="mb-6">
          Session created successfully.
        </Alert>
      )}

      {courses.length === 0 && !loading && (
        <Alert type="warning" className="mb-6">
          No courses found. Ask an administrator to add courses before creating sessions.
        </Alert>
      )}
      {terms.length === 0 && !loading && (
        <Alert type="warning" className="mb-6">
          No academic terms found. Ask an administrator to create one first.
        </Alert>
      )}

      {/* Sessions List */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>
              Sessions
              {sessions.length > 0 && (
                <span className="ml-2 text-sm font-normal text-slate-400">
                  ({sessions.length})
                </span>
              )}
            </CardTitle>
            <Button variant="secondary" size="sm" onClick={loadSessions}>
              Refresh
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-12">
              <div className="w-8 h-8 border-4 border-slate-700 border-t-cyan-500 rounded-full animate-spin mx-auto mb-3" />
              <p className="text-slate-400">Loading sessions...</p>
            </div>
          ) : sessions.length === 0 ? (
            <div className="text-center py-12">
              <Calendar className="w-12 h-12 mx-auto mb-3 text-slate-600" />
              <p className="text-slate-400">No sessions found. Create your first session.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {sessions.map((s) => (
                <div
                  key={s._id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between p-5 bg-gradient-to-r from-slate-900/60 to-slate-900/10 rounded-2xl border border-slate-800/80 hover:border-cyan-500/35 hover:scale-[1.005] hover:shadow-lg transition-all duration-300 gap-4"
                >
                  <div className="flex-1 min-w-0">
                    <h3 className="font-extrabold text-slate-105 text-base truncate group-hover:text-cyan-400">
                      {s.course?.name || "Subject Group"}
                    </h3>
                    <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-400 mt-2">
                      <span className="flex items-center gap-1.5 font-medium">
                        <Calendar className="w-3.5 h-3.5 text-slate-500" />
                        {s.sessionDate
                          ? new Date(s.sessionDate).toLocaleDateString(undefined, {dateStyle: 'medium'})
                          : s.scheduledAt
                          ? new Date(s.scheduledAt).toLocaleDateString(undefined, {dateStyle: 'medium'})
                          : "—"}
                      </span>
                      <span className="flex items-center gap-1.5 font-medium">
                        <Clock className="w-3.5 h-3.5 text-slate-500" />
                        {s.startTime} – {s.endTime}
                      </span>
                      <span className="flex items-center gap-1.5 font-medium">
                        <Users className="w-3.5 h-3.5 text-slate-500" />
                        Section {s.section}
                      </span>
                      {s.location && (
                        <span className="flex items-center gap-1.5 font-medium">
                          <MapPin className="w-3.5 h-3.5 text-slate-500" />
                          {s.location}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0 self-start sm:self-center">
                    <span className={`px-3 py-1 rounded-full text-[10px] font-black tracking-widest uppercase border ${statusBadge(s.status)}`}>
                      {s.status}
                    </span>
                    {s.status === "SCHEDULED" || s.status === "DRAFT" ? (
                      <Button 
                        size="sm" 
                        variant="primary" 
                        onClick={() => handleOpen(s._id)}
                        className="bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold px-4 rounded-xl transition-all"
                      >
                        Open
                      </Button>
                    ) : null}
                    {s.status === "OPEN" ? (
                      <Button 
                        size="sm" 
                        variant="danger" 
                        onClick={() => handleClose(s._id)}
                        className="bg-rose-600 hover:bg-rose-500 text-white font-bold px-4 rounded-xl transition-all"
                      >
                        Close
                      </Button>
                    ) : null}
                    {(s.status === "SCHEDULED" || s.status === "DRAFT") ? (
                      <Button 
                        size="sm" 
                        variant="secondary" 
                        onClick={() => handleCancel(s._id)}
                        className="bg-slate-800 hover:bg-slate-700 text-slate-350 font-bold px-3 rounded-xl transition-all"
                      >
                        Cancel
                      </Button>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Create Session Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 border border-slate-800 rounded-xl max-w-lg w-full p-6 shadow-2xl overflow-y-auto max-h-[92vh]">
            <h3 className="text-xl font-bold text-slate-100 mb-5">Create New Session</h3>

            {formError && <Alert type="error" className="mb-4">{formError}</Alert>}

            <form onSubmit={handleCreate} className="space-y-4">
              {/* Course */}
              <div className="flex flex-col">
                <label className="text-slate-400 text-sm font-medium mb-1">Course *</label>
                <select
                  className="w-full px-4 py-2.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-100 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500"
                  value={formCourse}
                  onChange={(e) => setFormCourse(e.target.value)}
                >
                  <option value="">Select course...</option>
                  {courses.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.name} ({c.code})
                    </option>
                  ))}
                </select>
              </div>

              {/* Academic Term */}
              <div className="flex flex-col">
                <label className="text-slate-400 text-sm font-medium mb-1">Academic Term *</label>
                <select
                  className="w-full px-4 py-2.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-100 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500"
                  value={formTerm}
                  onChange={(e) => setFormTerm(e.target.value)}
                >
                  <option value="">Select term...</option>
                  {terms.map((t) => (
                    <option key={t._id} value={t._id}>
                      {t.name} {t.status === "ACTIVE" ? "✓" : ""}
                    </option>
                  ))}
                </select>
              </div>

              {/* Section + Date side by side */}
              <div className="grid grid-cols-2 gap-4">
                <Input
                  label="Section *"
                  value={formSection}
                  onChange={(e) => setFormSection(e.target.value.toUpperCase())}
                  placeholder="e.g. A"
                  maxLength={10}
                />
                <Input
                  label="Session Date *"
                  type="date"
                  value={formDate}
                  onChange={(e) => setFormDate(e.target.value)}
                />
              </div>

              {/* Start / End time */}
              <div className="grid grid-cols-2 gap-4">
                <Input
                  label="Start Time *"
                  type="time"
                  value={formStart}
                  onChange={(e) => setFormStart(e.target.value)}
                />
                <Input
                  label="End Time *"
                  type="time"
                  value={formEnd}
                  onChange={(e) => setFormEnd(e.target.value)}
                />
              </div>

              {/* Type + Mode */}
              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col">
                  <label className="text-slate-400 text-sm font-medium mb-1">Session Type</label>
                  <select
                    className="w-full px-4 py-2.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-100 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500"
                    value={formType}
                    onChange={(e) => setFormType(e.target.value)}
                  >
                    {SESSION_TYPES.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
                <div className="flex flex-col">
                  <label className="text-slate-400 text-sm font-medium mb-1">Mode</label>
                  <select
                    className="w-full px-4 py-2.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-100 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500"
                    value={formMode}
                    onChange={(e) => setFormMode(e.target.value)}
                  >
                    {MODES.map((m) => (
                      <option key={m} value={m}>{m.replace("_", " ")}</option>
                    ))}
                  </select>
                </div>
              </div>

              <Input
                label="Location (optional)"
                value={formLocation}
                onChange={(e) => setFormLocation(e.target.value)}
                placeholder="e.g. Block A, Room 301"
              />

              {formMode !== "IN_PERSON" && (
                <Input
                  label="Meeting URL (optional)"
                  value={formMeetingUrl}
                  onChange={(e) => setFormMeetingUrl(e.target.value)}
                  placeholder="https://meet.example.com/..."
                />
              )}

              <div className="flex flex-col">
                <label className="text-slate-400 text-sm font-medium mb-1">Notes (optional)</label>
                <textarea
                  className="w-full px-4 py-2.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-100 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 resize-none h-20"
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  placeholder="Any notes for this session..."
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setIsModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="primary" disabled={submitting}>
                  {submitting ? "Creating..." : "Create Session"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default SessionsPage;

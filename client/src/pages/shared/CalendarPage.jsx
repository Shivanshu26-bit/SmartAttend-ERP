import React, { useEffect, useState } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "../../components/Card";
import Button from "../../components/Button";
import { Input } from "../../components/Form";
import Alert from "../../components/Alert";
import { events, department } from "../../api/endpoints";
import useAuthStore from "../../store/authStore";
import { Calendar as CalendarIcon, Plus, Trash2, Clock, MapPin, Tag } from "lucide-react";

const EVENT_TYPES = [
  { value: "HOLIDAY", label: "Holiday", color: "bg-red-500/20 text-red-400 border-red-500/30" },
  { value: "EXAM", label: "Exam", color: "bg-amber-500/20 text-amber-400 border-amber-500/30" },
  { value: "EVENT", label: "Event", color: "bg-cyan-500/20 text-cyan-400 border-cyan-500/30" },
  { value: "DEADLINE", label: "Assignment Deadline", color: "bg-purple-500/20 text-purple-400 border-purple-500/30" },
  { value: "TERM_START", label: "Semester Start", color: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30" },
  { value: "TERM_END", label: "Semester End", color: "bg-rose-500/20 text-rose-400 border-rose-500/30" },
];

const CalendarPage = () => {
  const { user } = useAuthStore();
  const isAdmin = user?.role === "ADMIN";

  const [allEvents, setAllEvents] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  // Form states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState("EVENT");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [deptId, setDeptId] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadAll();
  }, []);

  const loadAll = async () => {
    setLoading(true);
    setError(null);
    try {
      const [eventsRes, deptsRes] = await Promise.all([
        events.getEvents(),
        isAdmin ? department.listDepartments({ limit: 100 }) : Promise.resolve({ data: { data: [] } }),
      ]);
      setAllEvents(eventsRes.data.data || []);
      setDepartments(deptsRes.data.data || []);
    } catch (err) {
      setError("Failed to load academic calendar data.");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim() || !startDate || !endDate) {
      setError("Title, start date, and end date are required");
      return;
    }

    setSubmitting(true);
    setError(null);
    setSuccess(null);

    try {
      await events.createEvent({
        title: title.trim(),
        description: description.trim(),
        type,
        startDate,
        endDate,
        department: deptId || null,
      });

      setSuccess("Event posted to calendar successfully!");
      setTitle("");
      setDescription("");
      setType("EVENT");
      setStartDate("");
      setEndDate("");
      setDeptId("");
      setIsModalOpen(false);
      loadAll();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to post calendar event.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this event from the academic calendar?")) return;
    setError(null);
    setSuccess(null);
    try {
      await events.deleteEvent(id);
      setSuccess("Event deleted successfully.");
      loadAll();
    } catch (err) {
      setError("Failed to delete event.");
    }
  };

  const getTypeBadge = (evtType) => {
    const match = EVENT_TYPES.find((t) => t.value === evtType);
    return match ? (
      <span className={`px-2.5 py-1 rounded-full text-xs font-semibold border ${match.color}`}>
        {match.label}
      </span>
    ) : (
      <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-800 text-slate-400 border border-slate-700">
        {evtType}
      </span>
    );
  };

  return (
    <div>
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-100 flex items-center gap-2">
            <CalendarIcon className="w-8 h-8 text-cyan-400" /> Academic Calendar
          </h1>
          <p className="text-slate-400 mt-2">University timelines, exam slots, deadlines, and global holidays</p>
        </div>
        {isAdmin && (
          <Button variant="primary" onClick={() => setIsModalOpen(true)} className="gap-2">
            <Plus className="w-4 h-4" /> Add Event
          </Button>
        )}
      </div>

      {success && <Alert type="success" className="mb-6">{success}</Alert>}
      {error && <Alert type="error" className="mb-6">{error}</Alert>}

      {loading ? (
        <Card>
          <CardContent className="py-12 text-center">
            <div className="w-8 h-8 border-4 border-slate-700 border-t-cyan-500 rounded-full animate-spin mx-auto mb-3" />
            <p className="text-slate-400">Loading academic calendar...</p>
          </CardContent>
        </Card>
      ) : allEvents.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center text-slate-500">
            <CalendarIcon className="w-12 h-12 mx-auto mb-4 opacity-25" />
            <p className="font-semibold text-slate-300">No Events Scheduled</p>
            <p className="text-sm text-slate-500 mt-1">Check back later for academic announcements and calendar details.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {allEvents.map((event) => (
            <Card key={event._id} className="border border-slate-800 bg-slate-900/40 relative hover:border-slate-700 transition-colors">
              <CardContent className="p-6 space-y-4">
                <div className="flex justify-between items-start">
                  {getTypeBadge(event.type)}
                  {isAdmin && (
                    <button
                      onClick={() => handleDelete(event._id)}
                      className="text-slate-500 hover:text-red-400 transition-colors p-1"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <div>
                  <h3 className="text-lg font-bold text-slate-100">{event.title}</h3>
                  <p className="text-sm text-slate-400 mt-1">{event.description || "No description provided."}</p>
                </div>

                <div className="space-y-2 text-xs text-slate-400 pt-2 border-t border-slate-850">
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-slate-500" />
                    <span>
                      {new Date(event.startDate).toLocaleDateString()} - {new Date(event.endDate).toLocaleDateString()}
                    </span>
                  </div>
                  {event.department && (
                    <div className="flex items-center gap-2">
                      <Tag className="w-4 h-4 text-slate-500" />
                      <span>Dept: {event.department.code}</span>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Add Event Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 border border-slate-800 rounded-xl max-w-md w-full p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-slate-100 mb-4">Post Calendar Event</h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <Input
                label="Event Title *"
                placeholder="e.g. Midterm Examinations"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />

              <div className="flex flex-col">
                <label className="text-slate-400 text-sm font-medium mb-1">Event Type *</label>
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 focus:outline-none"
                >
                  {EVENT_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>{t.label}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <Input
                  label="Start Date *"
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  required
                />
                <Input
                  label="End Date *"
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  required
                />
              </div>

              <div className="flex flex-col">
                <label className="text-slate-400 text-sm font-medium mb-1">Target Department (Optional)</label>
                <select
                  value={deptId}
                  onChange={(e) => setDeptId(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 focus:outline-none"
                >
                  <option value="">Global / All Departments</option>
                  {departments.map((d) => (
                    <option key={d._id} value={d._id}>{d.name} ({d.code})</option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col">
                <label className="text-slate-400 text-sm font-medium mb-1">Description (Optional)</label>
                <textarea
                  className="w-full px-4 py-2.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 focus:outline-none h-20 resize-none text-sm"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Specify location or context..."
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
                <Button type="button" variant="secondary" onClick={() => setIsModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" disabled={submitting}>
                  {submitting ? "Posting..." : "Post Event"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default CalendarPage;

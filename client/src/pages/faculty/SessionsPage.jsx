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
import { session } from "../../api/endpoints";
import { Plus, Clock, Users, MapPin } from "lucide-react";

const SessionsPage = () => {
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showCreateForm, setShowCreateForm] = useState(false);

  useEffect(() => {
    loadSessions();
  }, []);

  const loadSessions = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await session.listSessions({ limit: 100 });
      setSessions(response.data.data || []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load sessions");
    } finally {
      setLoading(false);
    }
  };

  const handleOpenSession = async (sessionId) => {
    try {
      await session.openSession(sessionId);
      loadSessions();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to open session");
    }
  };

  const handleCloseSession = async (sessionId) => {
    try {
      await session.closeSession(sessionId);
      loadSessions();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to close session");
    }
  };

  return (
    <div>
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-100">
            Attendance Sessions
          </h1>
          <p className="text-slate-400 mt-2">
            Manage and monitor your class sessions
          </p>
        </div>
        <Button
          variant="primary"
          onClick={() => setShowCreateForm(!showCreateForm)}
          className="gap-2"
        >
          <Plus className="w-5 h-5" />
          Create Session
        </Button>
      </div>

      {error && (
        <Alert type="error" className="mb-6">
          {error}
        </Alert>
      )}

      {showCreateForm && (
        <Card className="mb-6 border-cyan-600/30 bg-cyan-600/5">
          <CardHeader>
            <CardTitle>Create New Session</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input label="Course" placeholder="Select course" />
              <Input label="Section" placeholder="e.g., A" />
              <Input type="datetime-local" label="Scheduled Time" />
              <Input
                label="Duration (minutes)"
                type="number"
                defaultValue="60"
              />
              <Button variant="primary" className="md:col-span-2">
                Create Session
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Sessions List</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8">
              <div className="w-8 h-8 border-4 border-slate-700 border-t-cyan-500 rounded-full animate-spin mx-auto mb-3" />
              <p className="text-slate-400">Loading sessions...</p>
            </div>
          ) : sessions.length === 0 ? (
            <div className="text-center py-8 text-slate-400">
              No sessions created yet
            </div>
          ) : (
            <div className="space-y-3">
              {sessions.map((s) => (
                <div
                  key={s._id}
                  className="flex items-center justify-between p-4 bg-slate-800/50 rounded-lg hover:bg-slate-800/70 transition-colors"
                >
                  <div className="flex-1">
                    <h3 className="font-medium text-slate-100">
                      {s.course?.name}
                    </h3>
                    <div className="flex flex-wrap gap-4 text-sm text-slate-400 mt-2">
                      <span className="flex items-center gap-1">
                        <Clock className="w-4 h-4" />
                        {new Date(s.scheduledAt).toLocaleString()}
                      </span>
                      <span className="flex items-center gap-1">
                        <Users className="w-4 h-4" />
                        Section {s.section}
                      </span>
                      <span className="flex items-center gap-1">
                        <MapPin className="w-4 h-4" />
                        {s.location || "TBA"}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span
                      className={`px-3 py-1 rounded-full text-sm font-medium ${
                        s.status === "OPEN"
                          ? "bg-green-600/20 text-green-400"
                          : s.status === "CLOSED"
                            ? "bg-slate-700/50 text-slate-400"
                            : "bg-blue-600/20 text-blue-400"
                      }`}
                    >
                      {s.status}
                    </span>
                    {s.status === "SCHEDULED" && (
                      <Button
                        size="sm"
                        variant="primary"
                        onClick={() => handleOpenSession(s._id)}
                      >
                        Open
                      </Button>
                    )}
                    {s.status === "OPEN" && (
                      <Button
                        size="sm"
                        variant="danger"
                        onClick={() => handleCloseSession(s._id)}
                      >
                        Close
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default SessionsPage;

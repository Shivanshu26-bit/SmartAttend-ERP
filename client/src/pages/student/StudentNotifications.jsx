import React, { useState, useEffect } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "../../components/Card";
import Button from "../../components/Button";
import Alert from "../../components/Alert";
import apiClient from "../../api/client";
import { Bell, CheckSquare, Trash2, Calendar, MessageSquare, ShieldAlert } from "lucide-react";

const StudentNotifications = () => {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadNotifications();
  }, []);

  const loadNotifications = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiClient.get("/notifications");
      setNotifications(res.data?.data || []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load notifications.");
    } finally {
      setLoading(false);
    }
  };

  const handleMarkAsRead = async (id) => {
    try {
      await apiClient.put(`/notifications/${id}/read`);
      // Update local state
      setNotifications((prev) =>
        prev.map((n) => (n._id === id ? { ...n, isRead: true } : n))
      );
    } catch (err) {
      setError("Failed to mark notification as read.");
    }
  };

  const handleMarkAllRead = async () => {
    try {
      const unread = notifications.filter((n) => !n.isRead);
      await Promise.all(unread.map((n) => apiClient.put(`/notifications/${n._id}/read`)));
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    } catch (err) {
      setError("Failed to mark all notifications as read.");
    }
  };

  const getIcon = (type) => {
    switch (type) {
      case "ALERT":
        return <ShieldAlert className="w-5 h-5 text-red-400" />;
      case "SESSION_CREATED":
        return <Calendar className="w-5 h-5 text-blue-400" />;
      case "LOW_ATTENDANCE":
        return <ShieldAlert className="w-5 h-5 text-amber-500" />;
      default:
        return <Bell className="w-5 h-5 text-cyan-400" />;
    }
  };

  return (
    <div className="max-w-3xl mx-auto">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-100 flex items-center gap-2">
            <Bell className="w-8 h-8 text-cyan-400" /> Notifications
          </h1>
          <p className="text-slate-400 mt-1">Stay updated with session schedules and attendance alerts</p>
        </div>
        {notifications.some((n) => !n.isRead) && (
          <Button onClick={handleMarkAllRead} variant="secondary" className="flex items-center gap-2 text-sm">
            <CheckSquare className="w-4 h-4" /> Mark All Read
          </Button>
        )}
      </div>

      {error && <Alert type="error" className="mb-6">{error}</Alert>}

      {loading ? (
        <Card className="border border-slate-800 bg-slate-900/40">
          <CardContent className="py-16 text-center">
            <div className="w-10 h-10 border-4 border-slate-800 border-t-cyan-500 rounded-full animate-spin mx-auto mb-4" />
            <p className="text-slate-400">Loading notifications...</p>
          </CardContent>
        </Card>
      ) : notifications.length === 0 ? (
        <Card className="border border-slate-800 bg-slate-900/40">
          <CardContent className="py-16 text-center">
            <Bell className="w-12 h-12 text-slate-600 mx-auto mb-4" />
            <p className="text-slate-300 font-medium text-lg">All caught up!</p>
            <p className="text-slate-500 text-sm mt-1">You have no new notifications.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {notifications.map((n) => (
            <div
              key={n._id}
              className={`p-4 rounded-xl border transition-all duration-200 flex items-start gap-4 ${
                n.isRead
                  ? "bg-slate-950/20 border-slate-800 text-slate-400"
                  : "bg-slate-900/60 border-cyan-500/20 shadow-lg shadow-cyan-500/5 text-slate-200"
              }`}
            >
              <div className="flex-shrink-0 mt-1">{getIcon(n.type)}</div>
              <div className="flex-1">
                <div className="flex justify-between items-start gap-2">
                  <h3 className={`font-semibold ${n.isRead ? "text-slate-400" : "text-slate-100"}`}>{n.title}</h3>
                  <span className="text-xs text-slate-500 whitespace-nowrap">{new Date(n.createdAt).toLocaleDateString()}</span>
                </div>
                <p className="text-sm mt-1 leading-relaxed">{n.message}</p>
                {!n.isRead && (
                  <button
                    onClick={() => handleMarkAsRead(n._id)}
                    className="text-xs text-cyan-400 hover:text-cyan-300 font-semibold mt-3 flex items-center gap-1"
                  >
                    Mark as read
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default StudentNotifications;

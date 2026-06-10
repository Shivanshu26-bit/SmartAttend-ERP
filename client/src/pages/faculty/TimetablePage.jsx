import React, { useEffect, useState } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "../../components/Card";
import { timetable } from "../../api/endpoints";
import { Calendar, Clock, MapPin, Video, RefreshCw, Users } from "lucide-react";
import Alert from "../../components/Alert";
import Button from "../../components/Button";

const DAYS = ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY", "SUNDAY"];

const FacultyTimetablePage = () => {
  const [schedule, setSchedule] = useState({});
  const [activeDay, setActiveDay] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadMyTimetable();
  }, []);

  const loadMyTimetable = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await timetable.getMyTimetable();
      const rawEntries = res.data.data || [];
      
      // Group entries by day of the week
      const grouped = {};
      DAYS.forEach((day) => {
        grouped[day] = [];
      });
      
      rawEntries.forEach((entry) => {
        if (grouped[entry.dayOfWeek]) {
          grouped[entry.dayOfWeek].push(entry);
        }
      });

      // Sort entries by start time within each day
      Object.keys(grouped).forEach((day) => {
        grouped[day].sort((a, b) => a.startTime.localeCompare(b.startTime));
      });

      setSchedule(grouped);

      // Set current day or first day with classes as active day
      const today = new Date().toLocaleDateString("en-US", { weekday: "long" }).toUpperCase();
      const defaultDay = DAYS.includes(today) ? today : "MONDAY";
      
      const dayWithClasses = DAYS.find(d => grouped[d] && grouped[d].length > 0) || defaultDay;
      setActiveDay(dayWithClasses);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load timetable.");
    } finally {
      setLoading(false);
    }
  };

  const activeDayEntries = schedule[activeDay] || [];

  return (
    <div>
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-100 flex items-center gap-2">
            <Calendar className="w-8 h-8 text-cyan-400" /> My Teaching Schedule
          </h1>
          <p className="text-slate-400 mt-2">View your allocated lectures, lab sessions, and classrooms</p>
        </div>
        <Button variant="secondary" size="sm" onClick={loadMyTimetable} disabled={loading}>
          <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
        </Button>
      </div>

      {error && <Alert type="error" className="mb-6">{error}</Alert>}

      {/* Day Selector Tabs */}
      <div className="flex flex-wrap gap-2 mb-6">
        {DAYS.map((day) => {
          const count = schedule[day]?.length || 0;
          const isActive = activeDay === day;
          return (
            <button
              key={day}
              onClick={() => setActiveDay(day)}
              className={`px-4 py-2.5 rounded-lg font-medium text-sm transition-all duration-200 flex items-center gap-2 ${
                isActive
                  ? "bg-cyan-500 text-slate-950 shadow-lg shadow-cyan-500/20"
                  : "bg-slate-900 text-slate-400 border border-slate-800 hover:bg-slate-800/80 hover:text-slate-200"
              }`}
            >
              <span>{day.charAt(0) + day.slice(1).toLowerCase()}</span>
              {count > 0 && (
                <span className={`text-xs px-2 py-0.5 rounded-full ${
                  isActive ? "bg-slate-950 text-cyan-400 font-bold" : "bg-slate-800 text-slate-400"
                }`}>
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {loading ? (
        <Card>
          <CardContent className="py-12 text-center">
            <div className="w-8 h-8 border-4 border-slate-700 border-t-cyan-500 rounded-full animate-spin mx-auto mb-3" />
            <p className="text-slate-400">Loading teaching schedule...</p>
          </CardContent>
        </Card>
      ) : activeDayEntries.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center text-slate-400">
            <Calendar className="w-12 h-12 mx-auto mb-4 opacity-20" />
            <p className="text-lg font-medium text-slate-300">No Lectures Scheduled</p>
            <p className="text-sm text-slate-500 mt-1">Take a break or prepare for upcoming classes.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {activeDayEntries.map((entry) => (
            <Card key={entry._id} className="border-l-4 border-l-cyan-500 bg-slate-900/40 backdrop-blur-md">
              <CardContent className="p-6">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  
                  {/* Left Side: Time and Course */}
                  <div className="flex items-start gap-4">
                    <div className="bg-slate-800/80 border border-slate-700/50 rounded-xl p-3 text-center min-w-[100px] flex flex-col justify-center">
                      <Clock className="w-4 h-4 text-cyan-400 mx-auto mb-1" />
                      <span className="text-sm font-semibold text-slate-100">{entry.startTime}</span>
                      <span className="text-xs text-slate-400 mt-0.5">{entry.endTime}</span>
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                          {entry.sessionType}
                        </span>
                        <span className="text-xs text-slate-500 font-medium">{entry.course?.code}</span>
                      </div>
                      <h3 className="text-lg font-bold text-slate-100 mt-1">{entry.course?.title}</h3>
                      <p className="text-sm text-slate-400 mt-1 flex items-center gap-1.5">
                        <Users className="w-4 h-4 text-slate-500" />
                        Target: <span className="text-slate-300 font-semibold">Section {entry.section}</span> 
                        <span className="text-slate-500">•</span> 
                        <span>Semester {entry.semester}</span>
                      </p>
                    </div>
                  </div>

                  {/* Right Side: Location and Room */}
                  <div className="flex items-center md:text-right">
                    {entry.isOnline ? (
                      <a
                        href={entry.meetingUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 px-4 py-2 rounded-lg font-semibold text-sm transition-all duration-200"
                      >
                        <Video className="w-4 h-4" /> Start Online Class
                      </a>
                    ) : (
                      <div className="flex items-center gap-2 md:justify-end text-slate-300 bg-slate-800/40 px-4 py-2.5 rounded-lg border border-slate-700/30">
                        <MapPin className="w-4 h-4 text-slate-500" />
                        <div>
                          <span className="font-semibold text-slate-200 block text-sm">Room {entry.room}</span>
                          <span className="text-xs text-slate-500 block">{entry.building || "Main Campus"}</span>
                        </div>
                      </div>
                    )}
                  </div>

                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default FacultyTimetablePage;

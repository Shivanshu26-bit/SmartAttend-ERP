import React, { useEffect, useState } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "../../components/Card";
import { timetable } from "../../api/endpoints";
import { Calendar, Clock, MapPin, Video, RefreshCw, BookOpen } from "lucide-react";
import Alert from "../../components/Alert";
import Button from "../../components/Button";

const DAYS = ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY", "SUNDAY"];

const StudentTimetablePage = () => {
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

      // Set first day with classes as active day, or Monday
      const today = new Date().toLocaleDateString("en-US", { weekday: "long" }).toUpperCase();
      const defaultDay = DAYS.includes(today) ? today : "MONDAY";
      
      // Find a day with classes if possible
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
            <Calendar className="w-8 h-8 text-cyan-400" /> My Class Schedule
          </h1>
          <p className="text-slate-400 mt-2">View your scheduled classes and lecture rooms</p>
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
            <p className="text-slate-400">Loading your schedule...</p>
          </CardContent>
        </Card>
      ) : activeDayEntries.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center text-slate-400">
            <Calendar className="w-12 h-12 mx-auto mb-4 opacity-20" />
            <p className="text-lg font-medium text-slate-300">No Classes Scheduled</p>
            <p className="text-sm text-slate-500 mt-1">Enjoy your day off or catch up on study!</p>
          </CardContent>
        </Card>
      ) : (
        <div className="relative pl-6 sm:pl-8 space-y-6 before:absolute before:left-3.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-gradient-to-b before:from-cyan-500 before:via-blue-500 before:to-slate-800">
          {activeDayEntries.map((entry, idx) => (
            <div key={entry._id} className="relative group">
              {/* Timeline marker node */}
              <div className="absolute -left-9 sm:-left-11 top-6 w-7 h-7 rounded-full bg-slate-950 border-2 border-cyan-500 flex items-center justify-center shadow-[0_0_10px_rgba(6,182,212,0.4)] group-hover:border-white transition-all duration-300">
                <span className="text-[10px] font-bold text-cyan-400 group-hover:text-white">{entry.slotNumber || (idx + 1)}</span>
              </div>

              <Card className="border border-slate-800/80 bg-gradient-to-r from-slate-900/60 to-slate-900/10 backdrop-blur-md hover:border-cyan-500/30 hover:translate-x-1 hover:shadow-lg hover:shadow-cyan-500/5 transition-all duration-300">
                <CardContent className="p-5 sm:p-6">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    
                    {/* Left Side: Time and Course */}
                    <div className="flex flex-col sm:flex-row items-start gap-4">
                      <div className="bg-slate-950 border border-slate-850 rounded-xl px-4 py-2.5 text-center min-w-[100px] flex flex-col justify-center shadow-inner">
                        <div className="flex items-center gap-1 justify-center text-[10px] uppercase font-bold text-cyan-500 tracking-wider">
                          <Clock className="w-3 h-3" />
                          Timing
                        </div>
                        <span className="text-sm font-extrabold text-slate-100 mt-1">{entry.startTime}</span>
                        <span className="text-xs text-slate-450 mt-0.5">{entry.endTime}</span>
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 uppercase tracking-wider">
                            {entry.sessionType || "Lecture"}
                          </span>
                          {entry.course?.code && (
                            <span className="text-xs text-slate-500 font-bold bg-slate-800/40 px-2 py-0.5 rounded border border-slate-700/30">
                              Code: {entry.course.code}
                            </span>
                          )}
                        </div>
                        <h3 className="text-lg font-black text-slate-100 mt-1.5 group-hover:text-cyan-400 transition-colors">
                          {entry.course?.title || entry.course?.name || "Subject Not Available"}
                        </h3>
                        <p className="text-xs text-slate-400 mt-2 flex items-center gap-1.5">
                          <span className="inline-block w-6 h-6 rounded-full bg-slate-800 flex items-center justify-center text-[10px] font-bold text-slate-300 border border-slate-700/50">
                            Dr
                          </span>
                          Lecturer: <span className="text-slate-200 font-semibold">{entry.faculty?.user ? `Dr. ${entry.faculty.user.firstName} ${entry.faculty.user.lastName}` : "Not Assigned"}</span>
                        </p>
                      </div>
                    </div>

                    {/* Right Side: Location and Room */}
                    <div className="flex items-center md:text-right shrink-0">
                      {entry.isOnline ? (
                        <a
                          href={entry.meetingUrl || "#"}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-2 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-slate-950 px-5 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider shadow-lg shadow-emerald-500/10 transition-all duration-300"
                        >
                          <Video className="w-3.5 h-3.5" /> Join Online Lecture
                        </a>
                      ) : (
                        <div className="flex items-center gap-2.5 md:justify-end text-slate-300 bg-slate-950/80 px-4 py-2.5 rounded-xl border border-slate-850 shadow-inner">
                          <div className="w-8 h-8 rounded-lg bg-slate-900 flex items-center justify-center text-slate-500">
                            <MapPin className="w-4 h-4" />
                          </div>
                          <div>
                            <span className="font-extrabold text-slate-100 block text-xs tracking-wide">
                              {entry.room || entry.roomNumber ? `Room ${entry.room || entry.roomNumber}` : "Room TBA"}
                            </span>
                            <span className="text-[10px] text-slate-500 block uppercase tracking-widest">{entry.building || "Academic Block A"}</span>
                          </div>
                        </div>
                      )}
                    </div>

                  </div>
                </CardContent>
              </Card>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default StudentTimetablePage;

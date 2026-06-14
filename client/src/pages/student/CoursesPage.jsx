import React, { useEffect, useState } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "../../components/Card";
import { enrollment, courseAllocation } from "../../api/endpoints";
import useAuthStore from "../../store/authStore";
import { BookOpen, Users, Clock, Layers } from "lucide-react";

const CoursesPage = () => {
  const user = useAuthStore((state) => state.user);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (user?.studentProfile || user?.facultyProfile) {
      loadCourses();
    }
  }, [user]);

  const loadCourses = async () => {
    setLoading(true);
    try {
      let enrolled = [];
      if (user?.role === "FACULTY") {
        const facId = user.facultyProfile?._id || user.facultyProfile;
        const response = await courseAllocation.listAllocations({ faculty: facId, limit: 100 });
        enrolled = (response.data?.data || []).map(e => e.course).filter(Boolean);
      } else {
        const studentId = user.studentProfile?._id || user.studentProfile;
        const response = await enrollment.listEnrollments({ student: studentId, limit: 100 });
        enrolled = (response.data?.data || []).map(e => e.course).filter(Boolean);
      }
      setCourses(enrolled);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load enrolled courses");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-100">
          {user?.role === "FACULTY" ? "Assigned Subjects" : "My Enrolled Subjects"}
        </h1>
        <p className="text-slate-400 mt-1 text-sm">
          {user?.role === "FACULTY"
            ? "Courses assigned to you this semester"
            : "Subjects you are enrolled in for this semester"}
        </p>
      </div>

      {error && (
        <div className="p-4 bg-red-900/40 border border-red-500/30 text-red-400 rounded-xl text-sm">
          {error}
        </div>
      )}

      {loading ? (
        <Card>
          <CardContent className="py-12 text-center">
            <div className="w-8 h-8 border-4 border-slate-700 border-t-primary-500 rounded-full animate-spin mx-auto mb-3" />
            <p className="text-slate-400">Loading courses...</p>
          </CardContent>
        </Card>
      ) : courses.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center">
            <BookOpen className="w-12 h-12 text-slate-700 mx-auto mb-3" />
            <p className="text-slate-300 font-semibold">No Enrolled Subjects</p>
            <p className="text-slate-500 text-sm mt-1">
              You have no courses enrolled for this semester. Contact your department administrator.
            </p>
          </CardContent>
        </Card>
      ) : (
        <>
          <p className="text-xs text-slate-500 font-medium">{courses.length} subject{courses.length !== 1 ? "s" : ""} found</p>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {courses.map((c, index) => (
              <Card key={`${c._id}-${index}`} className="card-hover cursor-pointer group">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1">
                      {/* Course name FIRST — large and prominent */}
                      <h3 className="text-base font-bold text-slate-100 leading-tight group-hover:text-primary-400 transition-colors">
                        {c.title || c.name || "Subject Name Not Available"}
                      </h3>
                      {/* Course code below — muted */}
                      {c.code && (
                        <p className="text-xs text-slate-500 mt-1 font-medium tracking-wide">
                          ({c.code})
                        </p>
                      )}
                    </div>
                    <div className="w-9 h-9 bg-primary-500/10 border border-primary-500/20 rounded-lg flex items-center justify-center shrink-0">
                      <BookOpen className="w-4 h-4 text-primary-400" />
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="pt-0">
                  {c.description && (
                    <p className="text-slate-400 text-sm mb-4 line-clamp-2 leading-relaxed">
                      {c.description}
                    </p>
                  )}
                  <div className="space-y-2 text-sm border-t border-slate-800/60 pt-3 mt-2">
                    {c.credits && (
                      <div className="flex items-center gap-2 text-slate-400">
                        <Layers className="w-3.5 h-3.5 text-slate-600" />
                        <span>{c.credits} Credits</span>
                      </div>
                    )}
                    {c.weeklyHours?.total && (
                      <div className="flex items-center gap-2 text-slate-400">
                        <Clock className="w-3.5 h-3.5 text-slate-600" />
                        <span>{c.weeklyHours.total} Hours / Week</span>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </>
      )}
    </div>
  );
};

export default CoursesPage;

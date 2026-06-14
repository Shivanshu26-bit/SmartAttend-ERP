import React, { useEffect, useState } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "../../components/Card";
import Button from "../../components/Button";
import { Input } from "../../components/Form";
import Alert from "../../components/Alert";
import { enrollment, gradebook, course, academicTerm } from "../../api/endpoints";
import { BookOpen, Search, Save, CheckCircle, RefreshCw } from "lucide-react";

export default function MarksEntryPage() {
  const [courses, setCourses] = useState([]);
  const [terms, setTerms] = useState([]);
  const [selectedCourse, setSelectedCourse] = useState("");
  const [selectedTerm, setSelectedTerm] = useState("");
  const [selectedSection, setSelectedSection] = useState("A");

  const [studentsList, setStudentsList] = useState([]);
  const [gradesMap, setGradesMap] = useState({}); // studentId -> gradeEntry object
  const [loading, setLoading] = useState(false);
  const [dataLoaded, setDataLoaded] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadMetadata();
  }, []);

  const loadMetadata = async () => {
    try {
      const [coursesRes, termsRes] = await Promise.all([
        course.listCourses({ limit: 100 }),
        academicTerm.listAcademicTerms({ limit: 100 })
      ]);
      const loadedCourses = coursesRes.data.data || [];
      const loadedTerms = termsRes.data.data || [];
      
      setCourses(loadedCourses);
      setTerms(loadedTerms);

      if (loadedCourses.length > 0) setSelectedCourse(loadedCourses[0]._id);
      
      const activeTerm = loadedTerms.find((t) => t.status === "ACTIVE") || loadedTerms[0];
      if (activeTerm) setSelectedTerm(activeTerm._id);
    } catch (err) {
      setError("Failed to load initial metadata.");
    }
  };

  const handleFetchStudents = async (e) => {
    if (e) e.preventDefault();
    if (!selectedCourse || !selectedTerm || !selectedSection.trim()) {
      setError("Please select Course, Term, and Section");
      return;
    }

    setLoading(true);
    setError(null);
    setSuccess(null);
    setDataLoaded(false);

    try {
      // 1. Fetch all student enrollments for this class
      const enrollRes = await enrollment.listEnrollments({
        course: selectedCourse,
        academicTerm: selectedTerm,
        section: selectedSection.toUpperCase(),
        limit: 100
      });
      const enrollments = enrollRes.data.data || [];

      // 2. Fetch existing gradebook entries
      const gradesRes = await gradebook.listGrades({
        course: selectedCourse,
        academicTerm: selectedTerm
      });
      const gradesList = gradesRes.data.data || [];

      // Map existing grades by student ID
      const gMap = {};
      gradesList.forEach((entry) => {
        const studentId = entry.student?._id || entry.student;
        gMap[studentId] = {
          midTermMarks: entry.midTermMarks || 0,
          assignmentMarks: entry.assignmentMarks || 0,
          endTermMarks: entry.endTermMarks || 0,
          total: entry.totalMarks || 0,
          grade: entry.grade || "F"
        };
      });

      // Prepare list of students
      const parsedStudents = enrollments.map((e) => {
        const studentObj = e.student || {};
        const sId = studentObj._id;
        
        // Initialize marks state if not already in gradesMap
        if (!gMap[sId]) {
          gMap[sId] = { midTermMarks: 0, assignmentMarks: 0, endTermMarks: 0, total: 0, grade: "F" };
        }

        return {
          id: sId,
          firstName: studentObj.user?.firstName || "N/A",
          lastName: studentObj.user?.lastName || "",
          rollNumber: studentObj.rollNumber || "N/A",
        };
      });

      setStudentsList(parsedStudents);
      setGradesMap(gMap);
      setDataLoaded(true);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to fetch student list.");
    } finally {
      setLoading(false);
    }
  };

  const handleMarksChange = (studentId, field, value) => {
    const num = Math.max(0, Number(value) || 0);
    
    // Boundary checks
    if (field === "midTermMarks" && num > 30) return;
    if (field === "assignmentMarks" && num > 20) return;
    if (field === "endTermMarks" && num > 50) return;

    setGradesMap((prev) => {
      const studentEntry = { ...prev[studentId], [field]: num };
      
      // Calculate derived total & grade
      const total = studentEntry.midTermMarks + studentEntry.assignmentMarks + studentEntry.endTermMarks;
      studentEntry.total = total;
      
      if (total >= 90) studentEntry.grade = "O";
      else if (total >= 80) studentEntry.grade = "A+";
      else if (total >= 70) studentEntry.grade = "A";
      else if (total >= 60) studentEntry.grade = "B+";
      else if (total >= 50) studentEntry.grade = "B";
      else if (total >= 40) studentEntry.grade = "C";
      else if (total >= 35) studentEntry.grade = "P";
      else studentEntry.grade = "F";

      return { ...prev, [studentId]: studentEntry };
    });
  };

  const handleSaveGrades = async () => {
    setSubmitting(true);
    setError(null);
    setSuccess(null);

    try {
      const marksList = Object.entries(gradesMap).map(([studentId, entry]) => ({
        student: studentId,
        midTermMarks: entry.midTermMarks,
        assignmentMarks: entry.assignmentMarks,
        endTermMarks: entry.endTermMarks
      }));

      await gradebook.saveBulkGrades({
        course: selectedCourse,
        academicTerm: selectedTerm,
        marksList
      });

      setSuccess("Successfully updated class grades in Gradebook!");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save grades.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-100 flex items-center gap-2">
            <BookOpen className="w-8 h-8 text-cyan-400" /> Internal Marks Entry
          </h1>
          <p className="text-slate-400 mt-2">Manage assignment scores, sessional tests, and end-semester grades</p>
        </div>
      </div>

      {error && <Alert type="error" className="mb-6">{error}</Alert>}
      {success && <Alert type="success" className="mb-6">{success}</Alert>}

      {/* Roster Select Controls */}
      <Card className="mb-6 border border-slate-800/80 bg-gradient-to-br from-slate-900/60 to-slate-900/20 backdrop-blur-md">
        <CardContent className="pt-6">
          <form onSubmit={handleFetchStudents} className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Course</label>
              <select
                className="w-full px-4 py-2.5 rounded-xl bg-slate-950/60 border border-slate-800 text-slate-100 focus:outline-none focus:border-cyan-500 transition-all font-medium text-sm"
                value={selectedCourse}
                onChange={(e) => setSelectedCourse(e.target.value)}
              >
                {courses.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name} ({c.code})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Academic Term</label>
              <select
                className="w-full px-4 py-2.5 rounded-xl bg-slate-950/60 border border-slate-800 text-slate-100 focus:outline-none focus:border-cyan-500 transition-all font-medium text-sm"
                value={selectedTerm}
                onChange={(e) => setSelectedTerm(e.target.value)}
              >
                {terms.map((t) => (
                  <option key={t._id} value={t._id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <Input
                label="Section"
                value={selectedSection}
                onChange={(e) => setSelectedSection(e.target.value.toUpperCase())}
                placeholder="e.g. A"
                className="mb-0 bg-slate-950/60 border-slate-800 text-slate-100 rounded-xl"
              />
            </div>

            <div>
              <Button type="submit" variant="primary" className="w-full gap-2 py-3 rounded-xl font-bold transition-all shadow-md shadow-cyan-500/10">
                <Search className="w-4 h-4" /> Load Student Roster
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {loading && (
        <div className="text-center py-16">
          <div className="w-10 h-10 border-4 border-slate-850 border-t-cyan-500 rounded-full animate-spin mx-auto mb-4" />
          <p className="text-slate-400 text-xs font-bold uppercase tracking-wider">Loading Student registry...</p>
        </div>
      )}

      {dataLoaded && !loading && (
        <Card className="border border-slate-800/80 bg-gradient-to-r from-slate-900/60 to-slate-900/10 backdrop-blur-md">
          <CardHeader className="border-b border-slate-800/60 pb-4">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div>
                <CardTitle className="text-lg font-black text-slate-100">Roster & Grade Sheets</CardTitle>
                <p className="text-xs text-slate-400 mt-1">{studentsList.length} students enrolled in this section</p>
              </div>
              <Button
                variant="primary"
                onClick={handleSaveGrades}
                disabled={submitting}
                className="gap-2 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-extrabold px-6 py-2.5 rounded-xl transition-all shadow-lg shadow-cyan-500/10"
              >
                <Save className="w-4 h-4" />
                {submitting ? "Saving..." : "Save Grades"}
              </Button>
            </div>
          </CardHeader>
          <CardContent className="pt-6">
            {studentsList.length === 0 ? (
              <div className="text-center py-12 text-slate-550 italic">No students are currently enrolled in this class section.</div>
            ) : (
              <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-950/30 shadow-inner">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-900/40 text-slate-450 border-b border-slate-800 text-[10px] font-extrabold uppercase tracking-wider">
                      <th className="px-6 py-4">Roll Number</th>
                      <th className="px-6 py-4">Student Name</th>
                      <th className="px-6 py-4 text-center">Mid-Term (Max 30)</th>
                      <th className="px-6 py-4 text-center">Assignments (Max 20)</th>
                      <th className="px-6 py-4 text-center">End-Semester (Max 50)</th>
                      <th className="px-6 py-4 text-center">Total (100)</th>
                      <th className="px-6 py-4 text-center">Grade</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-850 text-slate-300 text-sm">
                    {studentsList.map((student) => {
                      const entry = gradesMap[student.id] || { midTermMarks: 0, assignmentMarks: 0, endTermMarks: 0, total: 0, grade: "F" };
                      return (
                        <tr key={student.id} className="hover:bg-slate-900/25 transition-colors duration-200">
                          <td className="px-6 py-4 font-bold text-cyan-400 font-mono text-xs">{student.rollNumber}</td>
                          <td className="px-6 py-4 text-slate-105 font-bold">{student.firstName} {student.lastName}</td>
                          <td className="px-6 py-4 text-center">
                            <input
                              type="number"
                              min="0"
                              max="30"
                              value={entry.midTermMarks}
                              onChange={(e) => handleMarksChange(student.id, "midTermMarks", e.target.value)}
                              className="w-20 px-3 py-1.5 text-center rounded-xl bg-slate-950/80 border border-slate-800 hover:border-slate-700 text-slate-100 focus:outline-none focus:border-cyan-500 font-extrabold text-sm transition-all"
                            />
                          </td>
                          <td className="px-6 py-4 text-center">
                            <input
                              type="number"
                              min="0"
                              max="20"
                              value={entry.assignmentMarks}
                              onChange={(e) => handleMarksChange(student.id, "assignmentMarks", e.target.value)}
                              className="w-20 px-3 py-1.5 text-center rounded-xl bg-slate-950/80 border border-slate-800 hover:border-slate-700 text-slate-100 focus:outline-none focus:border-cyan-500 font-extrabold text-sm transition-all"
                            />
                          </td>
                          <td className="px-6 py-4 text-center">
                            <input
                              type="number"
                              min="0"
                              max="50"
                              value={entry.endTermMarks}
                              onChange={(e) => handleMarksChange(student.id, "endTermMarks", e.target.value)}
                              className="w-20 px-3 py-1.5 text-center rounded-xl bg-slate-950/80 border border-slate-800 hover:border-slate-700 text-slate-100 focus:outline-none focus:border-cyan-500 font-extrabold text-sm transition-all"
                            />
                          </td>
                          <td className="px-6 py-4 text-center font-black text-slate-100 font-mono text-sm">{entry.total}</td>
                          <td className="px-6 py-4 text-center font-semibold">
                            <span className={`px-3 py-1 rounded-full text-[10px] font-black tracking-wider uppercase border ${
                              entry.grade === "F" || entry.grade === "AB" 
                                ? "bg-rose-500/10 text-rose-400 border-rose-500/20" 
                                : "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                            }`}>
                              {entry.grade}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

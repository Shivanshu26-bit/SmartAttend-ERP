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
      <Card className="mb-6">
        <CardContent className="pt-6">
          <form onSubmit={handleFetchStudents} className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2 font-semibold">Course</label>
              <select
                className="w-full px-4 py-2.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-100 focus:outline-none focus:border-cyan-500"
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
              <label className="block text-sm font-medium text-slate-300 mb-2 font-semibold">Academic Term</label>
              <select
                className="w-full px-4 py-2.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-100 focus:outline-none focus:border-cyan-500"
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
                className="mb-0"
              />
            </div>

            <div>
              <Button type="submit" variant="primary" className="w-full gap-2">
                <Search className="w-4 h-4" /> Load Student Roster
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {loading && (
        <div className="text-center py-16">
          <div className="w-10 h-10 border-4 border-slate-700 border-t-cyan-500 rounded-full animate-spin mx-auto mb-4" />
          <p className="text-slate-400">Fetching student registry and scores...</p>
        </div>
      )}

      {dataLoaded && !loading && (
        <Card>
          <CardHeader>
            <div className="flex justify-between items-center">
              <CardTitle>Roster Details — {studentsList.length} Students Enrolled</CardTitle>
              <Button
                variant="primary"
                onClick={handleSaveGrades}
                disabled={submitting}
                className="gap-2 bg-cyan-600 hover:bg-cyan-500 text-white font-bold"
              >
                <Save className="w-4 h-4" />
                {submitting ? "Saving..." : "Save Grades"}
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {studentsList.length === 0 ? (
              <p className="text-center py-12 text-slate-400">No students are currently enrolled in this class section.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="border-b border-slate-800 text-xs uppercase font-semibold text-slate-400 tracking-wider">
                      <th className="px-4 py-3">Roll Number</th>
                      <th className="px-4 py-3">Student Name</th>
                      <th className="px-4 py-3 text-center">Mid-Term (Max 30)</th>
                      <th className="px-4 py-3 text-center">Assignments (Max 20)</th>
                      <th className="px-4 py-3 text-center">End-Semester (Max 50)</th>
                      <th className="px-4 py-3 text-center">Total (100)</th>
                      <th className="px-4 py-3 text-center">Grade</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800 text-slate-300 text-sm">
                    {studentsList.map((student) => {
                      const entry = gradesMap[student.id] || { midTermMarks: 0, assignmentMarks: 0, endTermMarks: 0, total: 0, grade: "F" };
                      return (
                        <tr key={student.id} className="hover:bg-slate-900/40 transition-colors">
                          <td className="px-4 py-3 font-semibold text-cyan-400 font-mono">{student.rollNumber}</td>
                          <td className="px-4 py-3 text-slate-100 font-medium">{student.firstName} {student.lastName}</td>
                          <td className="px-4 py-3 text-center">
                            <input
                              type="number"
                              min="0"
                              max="30"
                              value={entry.midTermMarks}
                              onChange={(e) => handleMarksChange(student.id, "midTermMarks", e.target.value)}
                              className="w-20 px-2 py-1 text-center rounded bg-slate-950 border border-slate-700 text-slate-100 focus:outline-none focus:border-cyan-500 font-semibold"
                            />
                          </td>
                          <td className="px-4 py-3 text-center">
                            <input
                              type="number"
                              min="0"
                              max="20"
                              value={entry.assignmentMarks}
                              onChange={(e) => handleMarksChange(student.id, "assignmentMarks", e.target.value)}
                              className="w-20 px-2 py-1 text-center rounded bg-slate-950 border border-slate-700 text-slate-100 focus:outline-none focus:border-cyan-500 font-semibold"
                            />
                          </td>
                          <td className="px-4 py-3 text-center">
                            <input
                              type="number"
                              min="0"
                              max="50"
                              value={entry.endTermMarks}
                              onChange={(e) => handleMarksChange(student.id, "endTermMarks", e.target.value)}
                              className="w-20 px-2 py-1 text-center rounded bg-slate-950 border border-slate-700 text-slate-100 focus:outline-none focus:border-cyan-500 font-semibold"
                            />
                          </td>
                          <td className="px-4 py-3 text-center font-bold text-slate-100 font-mono">{entry.total}</td>
                          <td className="px-4 py-3 text-center font-semibold">
                            <span className={`px-2.5 py-0.5 rounded text-xs font-bold ${
                              entry.grade === "F" || entry.grade === "AB" ? "bg-red-500/20 text-red-400 border border-red-500/10" : "bg-green-500/20 text-green-400 border border-green-500/10"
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

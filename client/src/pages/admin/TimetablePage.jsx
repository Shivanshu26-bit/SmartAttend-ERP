import React, { useEffect, useState } from "react";
import { Plus, Edit2, Trash2, Search, Calendar, Clock, MapPin, Video, RefreshCw } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "../../components/Card";
import Button from "../../components/Button";
import { Input } from "../../components/Form";
import Alert from "../../components/Alert";
import { timetable, department, course, faculty, academicTerm } from "../../api/endpoints";

const DAYS = ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY", "SUNDAY"];
const SESSION_TYPES = ["LECTURE", "TUTORIAL", "PRACTICAL", "LAB", "SEMINAR"];
const RECURRENCE_TYPES = ["WEEKLY", "ODD_WEEK", "EVEN_WEEK", "CUSTOM"];
const STATUSES = ["ACTIVE", "SUSPENDED", "CANCELLED", "ARCHIVED"];

const TimetablePage = () => {
  const [entries, setEntries] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [courses, setCourses] = useState([]);
  const [faculties, setFaculties] = useState([]);
  const [terms, setTerms] = useState([]);
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  // Filters
  const [searchTerm, setSearchTerm] = useState("");
  const [filterCourse, setFilterCourse] = useState("");
  const [filterFaculty, setFilterFaculty] = useState("");
  const [filterDept, setFilterDept] = useState("");
  const [filterDay, setFilterDay] = useState("");

  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const limit = 10;

  // Modal form states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState(null);
  const [formTermId, setFormTermId] = useState("");
  const [formDeptId, setFormDeptId] = useState("");
  const [formCourseId, setFormCourseId] = useState("");
  const [formFacultyId, setFormFacultyId] = useState("");
  const [formSection, setFormSection] = useState("");
  const [formBatchYear, setFormBatchYear] = useState(new Date().getFullYear());
  const [formSemester, setFormSemester] = useState(1);
  const [formDay, setFormDay] = useState("MONDAY");
  const [formStartTime, setFormStartTime] = useState("09:00");
  const [formEndTime, setFormEndTime] = useState("10:00");
  const [formSessionType, setFormSessionType] = useState("LECTURE");
  const [formRecurrence, setFormRecurrence] = useState("WEEKLY");
  const [formRoom, setFormRoom] = useState("");
  const [formBuilding, setFormBuilding] = useState("");
  const [formCampus, setFormCampus] = useState("");
  const [formIsOnline, setFormIsOnline] = useState(false);
  const [formMeetingUrl, setFormMeetingUrl] = useState("");
  const [formEffectiveFrom, setFormEffectiveFrom] = useState("");
  const [formEffectiveTo, setFormEffectiveTo] = useState("");
  const [formStatus, setFormStatus] = useState("ACTIVE");
  const [formError, setFormError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadInitialData();
  }, []);

  const loadInitialData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [deptsRes, coursesRes, facultiesRes, termsRes] = await Promise.all([
        department.listDepartments({ limit: 100 }),
        course.listCourses({ limit: 100 }),
        faculty.listFaculty({ limit: 100 }),
        academicTerm.listAcademicTerms({ limit: 100 }),
      ]);

      const loadedDepts = deptsRes.data.data || [];
      const loadedCourses = coursesRes.data.data || [];
      const loadedFaculties = facultiesRes.data.data || [];
      const loadedTerms = termsRes.data.data || [];

      setDepartments(loadedDepts);
      setCourses(loadedCourses);
      setFaculties(loadedFaculties);
      setTerms(loadedTerms);

      // Pre-populate modal form dropdown defaults
      if (loadedTerms.length > 0) setFormTermId(loadedTerms[0]._id);
      if (loadedDepts.length > 0) setFormDeptId(loadedDepts[0]._id);
      if (loadedCourses.length > 0) setFormCourseId(loadedCourses[0]._id);
      if (loadedFaculties.length > 0) setFormFacultyId(loadedFaculties[0]._id);

      // Set default effective dates
      const today = new Date().toISOString().split("T")[0];
      const nextYear = new Date();
      nextYear.setFullYear(nextYear.getFullYear() + 1);
      const oneYearLater = nextYear.toISOString().split("T")[0];
      setFormEffectiveFrom(today);
      setFormEffectiveTo(oneYearLater);

      // Now load timetable entries
      await loadTimetables(1, {
        dept: "",
        course: "",
        faculty: "",
        day: "",
        search: "",
      });
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load master registries.");
      setLoading(false);
    }
  };

  const loadTimetables = async (pageToLoad = currentPage, currentFilters = {}) => {
    setLoading(true);
    setError(null);
    try {
      const params = {
        page: pageToLoad,
        limit,
      };

      const searchVal = currentFilters.search !== undefined ? currentFilters.search : searchTerm;
      const deptVal = currentFilters.dept !== undefined ? currentFilters.dept : filterDept;
      const courseVal = currentFilters.course !== undefined ? currentFilters.course : filterCourse;
      const facultyVal = currentFilters.faculty !== undefined ? currentFilters.faculty : filterFaculty;
      const dayVal = currentFilters.day !== undefined ? currentFilters.day : filterDay;

      if (searchVal) params.search = searchVal;
      if (deptVal) params.department = deptVal;
      if (courseVal) params.course = courseVal;
      if (facultyVal) params.faculty = facultyVal;
      if (dayVal) params.dayOfWeek = dayVal;

      const res = await timetable.listTimetableEntries(params);
      setEntries(res.data.data || []);
      setTotalPages(res.data.pagination?.totalPages || 1);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load timetable entries.");
    } finally {
      setLoading(false);
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setCurrentPage(1);
    loadTimetables(1);
  };

  const handleFilterChange = (type, value) => {
    setCurrentPage(1);
    const updatedFilters = {};
    if (type === "dept") {
      setFilterDept(value);
      updatedFilters.dept = value;
    } else if (type === "course") {
      setFilterCourse(value);
      updatedFilters.course = value;
    } else if (type === "faculty") {
      setFilterFaculty(value);
      updatedFilters.faculty = value;
    } else if (type === "day") {
      setFilterDay(value);
      updatedFilters.day = value;
    }
    loadTimetables(1, updatedFilters);
  };

  const handlePageChange = (newPage) => {
    setCurrentPage(newPage);
    loadTimetables(newPage);
  };

  const openAddModal = () => {
    setEditingEntry(null);
    setFormSection("");
    setFormBatchYear(new Date().getFullYear());
    setFormSemester(1);
    setFormDay("MONDAY");
    setFormStartTime("09:00");
    setFormEndTime("10:00");
    setFormSessionType("LECTURE");
    setFormRecurrence("WEEKLY");
    setFormRoom("");
    setFormBuilding("");
    setFormCampus("");
    setFormIsOnline(false);
    setFormMeetingUrl("");
    setFormStatus("ACTIVE");
    
    const today = new Date().toISOString().split("T")[0];
    const nextYear = new Date();
    nextYear.setFullYear(nextYear.getFullYear() + 1);
    const oneYearLater = nextYear.toISOString().split("T")[0];
    setFormEffectiveFrom(today);
    setFormEffectiveTo(oneYearLater);

    if (terms.length > 0) setFormTermId(terms[0]._id);
    if (departments.length > 0) setFormDeptId(departments[0]._id);
    if (courses.length > 0) setFormCourseId(courses[0]._id);
    if (faculties.length > 0) setFormFacultyId(faculties[0]._id);

    setFormError(null);
    setIsModalOpen(true);
  };

  const openEditModal = (entry) => {
    setEditingEntry(entry);
    setFormTermId(entry.academicTerm?._id || entry.academicTerm || "");
    setFormDeptId(entry.department?._id || entry.department || "");
    setFormCourseId(entry.course?._id || entry.course || "");
    setFormFacultyId(entry.faculty?._id || entry.faculty || "");
    setFormSection(entry.section || "");
    setFormBatchYear(entry.batchYear || new Date().getFullYear());
    setFormSemester(entry.semester || 1);
    setFormDay(entry.dayOfWeek || "MONDAY");
    setFormStartTime(entry.startTime || "09:00");
    setFormEndTime(entry.endTime || "10:00");
    setFormSessionType(entry.sessionType || "LECTURE");
    setFormRecurrence(entry.recurrence || "WEEKLY");
    setFormRoom(entry.room || "");
    setFormBuilding(entry.building || "");
    setFormCampus(entry.campus || "");
    setFormIsOnline(entry.isOnline || false);
    setFormMeetingUrl(entry.meetingUrl || "");
    setFormStatus(entry.status || "ACTIVE");
    
    if (entry.effectiveFrom) {
      setFormEffectiveFrom(new Date(entry.effectiveFrom).toISOString().split("T")[0]);
    }
    if (entry.effectiveTo) {
      setFormEffectiveTo(new Date(entry.effectiveTo).toISOString().split("T")[0]);
    }

    setFormError(null);
    setIsModalOpen(true);
  };

  const handleModalSubmit = async (e) => {
    e.preventDefault();
    setSuccessMsg(null);
    setFormError(null);

    if (!formTermId || !formDeptId || !formCourseId || !formFacultyId || !formSection.trim()) {
      setFormError("Term, Department, Course, Faculty, and Section are required.");
      return;
    }

    if (formStartTime >= formEndTime) {
      setFormError("Start Time must be strictly before End Time.");
      return;
    }

    if (formEffectiveFrom >= formEffectiveTo) {
      setFormError("Effective From date must be strictly before Effective To date.");
      return;
    }

    if (formIsOnline && !formMeetingUrl.trim()) {
      setFormError("Meeting URL is required for online classes.");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        academicTerm: formTermId,
        department: formDeptId,
        course: formCourseId,
        faculty: formFacultyId,
        section: formSection.toUpperCase().trim(),
        batchYear: Number(formBatchYear),
        semester: Number(formSemester),
        dayOfWeek: formDay,
        startTime: formStartTime,
        endTime: formEndTime,
        sessionType: formSessionType,
        recurrence: formRecurrence,
        room: formRoom || undefined,
        building: formBuilding || undefined,
        campus: formCampus || undefined,
        isOnline: formIsOnline,
        meetingUrl: formIsOnline ? formMeetingUrl.trim() : undefined,
        effectiveFrom: new Date(formEffectiveFrom).toISOString(),
        effectiveTo: new Date(formEffectiveTo).toISOString(),
        status: formStatus,
      };

      if (editingEntry) {
        await timetable.updateTimetableEntry(editingEntry._id, payload);
        setSuccessMsg("Timetable entry updated successfully.");
      } else {
        await timetable.createTimetableEntry(payload);
        setSuccessMsg("Timetable entry created successfully.");
      }

      setIsModalOpen(false);
      loadTimetables();
    } catch (err) {
      setFormError(err.response?.data?.message || "Operation failed.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this timetable entry?")) return;
    setSuccessMsg(null);
    setError(null);
    try {
      await timetable.deleteTimetableEntry(id);
      setSuccessMsg("Timetable entry deleted successfully.");
      loadTimetables();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete timetable entry.");
    }
  };

  return (
    <div>
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-100 flex items-center gap-2">
            <Calendar className="w-8 h-8 text-cyan-400" /> Timetable Management
          </h1>
          <p className="text-slate-400 mt-2">Manage course schedules, class slots, and location geofences</p>
        </div>
        <Button
          variant="primary"
          className="gap-2"
          onClick={openAddModal}
          disabled={departments.length === 0 || courses.length === 0 || faculties.length === 0 || terms.length === 0}
        >
          <Plus className="w-5 h-5" />
          Add Schedule
        </Button>
      </div>

      {successMsg && <Alert type="success" className="mb-6">{successMsg}</Alert>}
      {error && <Alert type="error" className="mb-6">{error}</Alert>}

      {/* Warnings for empty registers */}
      {terms.length === 0 && !loading && (
        <Alert type="warning" className="mb-6">Please seed Academic Terms before managing schedules.</Alert>
      )}

      {/* Filters Card */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Filters & Search</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSearchSubmit} className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-4">
            <div className="md:col-span-1">
              <Input
                placeholder="Search Section/Room..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="mb-0"
              />
            </div>
            
            <select
              className="px-4 py-2.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-100 focus:outline-none focus:border-cyan-500 text-sm"
              value={filterDept}
              onChange={(e) => handleFilterChange("dept", e.target.value)}
            >
              <option value="">All Departments</option>
              {departments.map((d) => (
                <option key={d._id} value={d._id}>{d.code}</option>
              ))}
            </select>

            <select
              className="px-4 py-2.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-100 focus:outline-none focus:border-cyan-500 text-sm"
              value={filterCourse}
              onChange={(e) => handleFilterChange("course", e.target.value)}
            >
              <option value="">All Courses</option>
              {courses.map((c) => (
                <option key={c._id} value={c._id}>{c.code} - {c.title}</option>
              ))}
            </select>

            <select
              className="px-4 py-2.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-100 focus:outline-none focus:border-cyan-500 text-sm"
              value={filterFaculty}
              onChange={(e) => handleFilterChange("faculty", e.target.value)}
            >
              <option value="">All Faculty</option>
              {faculties.map((f) => (
                <option key={f._id} value={f._id}>{f.user?.firstName} {f.user?.lastName}</option>
              ))}
            </select>

            <select
              className="px-4 py-2.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-100 focus:outline-none focus:border-cyan-500 text-sm"
              value={filterDay}
              onChange={(e) => handleFilterChange("day", e.target.value)}
            >
              <option value="">All Days</option>
              {DAYS.map((day) => (
                <option key={day} value={day}>{day}</option>
              ))}
            </select>
          </form>
        </CardContent>
      </Card>

      {/* Timetable List Card */}
      <Card>
        <CardHeader className="flex flex-row justify-between items-center">
          <CardTitle>Schedule Entries</CardTitle>
          <Button variant="secondary" size="sm" onClick={() => loadTimetables()} disabled={loading}>
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          </Button>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-12">
              <div className="w-8 h-8 border-4 border-slate-700 border-t-cyan-500 rounded-full animate-spin mx-auto mb-3" />
              <p className="text-slate-400">Loading schedules...</p>
            </div>
          ) : entries.length === 0 ? (
            <div className="text-center py-12 text-slate-400">
              <Calendar className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p>No timetable schedules found.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-800 text-left">
                    <th className="px-4 py-3 text-sm font-semibold text-slate-300">Slot / Day</th>
                    <th className="px-4 py-3 text-sm font-semibold text-slate-300">Course</th>
                    <th className="px-4 py-3 text-sm font-semibold text-slate-300">Faculty</th>
                    <th className="px-4 py-3 text-sm font-semibold text-slate-300">Sec / Sem</th>
                    <th className="px-4 py-3 text-sm font-semibold text-slate-300">Location</th>
                    <th className="px-4 py-3 text-sm font-semibold text-slate-300">Recurrence</th>
                    <th className="px-4 py-3 text-right text-sm font-semibold text-slate-300">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {entries.map((entry) => (
                    <tr key={entry._id} className="border-b border-slate-800 hover:bg-slate-800/30">
                      <td className="px-4 py-3">
                        <span className="font-semibold text-cyan-400 block">{entry.dayOfWeek}</span>
                        <span className="text-xs text-slate-400 flex items-center gap-1 mt-0.5">
                          <Clock className="w-3.5 h-3.5" /> {entry.startTime} - {entry.endTime}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-slate-100 font-medium block">{entry.course?.title || "N/A"}</span>
                        <span className="text-xs text-slate-400">{entry.course?.code || "N/A"}</span>
                      </td>
                      <td className="px-4 py-3 text-slate-300">
                        {entry.faculty?.user ? `${entry.faculty.user.firstName} ${entry.faculty.user.lastName}` : "N/A"}
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-slate-300 block font-semibold">Sec {entry.section}</span>
                        <span className="text-xs text-slate-500">Sem {entry.semester}</span>
                      </td>
                      <td className="px-4 py-3">
                        {entry.isOnline ? (
                          <span className="flex items-center gap-1 text-xs text-emerald-400 bg-emerald-950/20 border border-emerald-500/20 px-2 py-0.5 rounded-full w-max">
                            <Video className="w-3.5 h-3.5" /> Online
                          </span>
                        ) : (
                          <span className="text-slate-300 text-xs flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 text-slate-500" />
                            {entry.room ? `${entry.room}, ${entry.building || ""}` : "No Room Info"}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-slate-400 text-xs px-2.5 py-1 rounded-full bg-slate-800 border border-slate-700">
                          {entry.recurrence}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right space-x-2">
                        <Button variant="secondary" size="sm" onClick={() => openEditModal(entry)}>
                          <Edit2 className="w-4 h-4" />
                        </Button>
                        <Button variant="danger" size="sm" onClick={() => handleDelete(entry._id)}>
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between border-t border-slate-800 pt-4 mt-4">
                  <span className="text-sm text-slate-400">Page {currentPage} of {totalPages}</span>
                  <div className="flex gap-2">
                    <Button variant="secondary" size="sm" disabled={currentPage <= 1} onClick={() => handlePageChange(currentPage - 1)}>
                      Previous
                    </Button>
                    <Button variant="secondary" size="sm" disabled={currentPage >= totalPages} onClick={() => handlePageChange(currentPage + 1)}>
                      Next
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Create / Edit Schedule Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 border border-slate-800 rounded-xl max-w-lg w-full p-6 shadow-2xl overflow-y-auto max-h-[90vh]">
            <h3 className="text-xl font-bold text-slate-100 mb-4">
              {editingEntry ? "Edit Timetable Schedule" : "Add Timetable Schedule"}
            </h3>
            {formError && <Alert type="error" className="mb-4">{formError}</Alert>}
            <form onSubmit={handleModalSubmit} className="space-y-4">
              
              {/* Select Term and Dept */}
              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col">
                  <label className="text-slate-400 text-sm font-medium mb-1">Academic Term</label>
                  <select
                    className="w-full px-4 py-2.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-100 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500"
                    value={formTermId}
                    onChange={(e) => setFormTermId(e.target.value)}
                  >
                    {terms.map((t) => (
                      <option key={t._id} value={t._id}>{t.name} ({t.code})</option>
                    ))}
                  </select>
                </div>
                <div className="flex flex-col">
                  <label className="text-slate-400 text-sm font-medium mb-1">Department</label>
                  <select
                    className="w-full px-4 py-2.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-100 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500"
                    value={formDeptId}
                    onChange={(e) => setFormDeptId(e.target.value)}
                  >
                    {departments.map((d) => (
                      <option key={d._id} value={d._id}>{d.name} ({d.code})</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Select Course and Faculty */}
              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col">
                  <label className="text-slate-400 text-sm font-medium mb-1">Course</label>
                  <select
                    className="w-full px-4 py-2.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-100 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500"
                    value={formCourseId}
                    onChange={(e) => setFormCourseId(e.target.value)}
                  >
                    {courses.map((c) => (
                      <option key={c._id} value={c._id}>{c.code} - {c.title}</option>
                    ))}
                  </select>
                </div>
                <div className="flex flex-col">
                  <label className="text-slate-400 text-sm font-medium mb-1">Faculty Coordinator</label>
                  <select
                    className="w-full px-4 py-2.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-100 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500"
                    value={formFacultyId}
                    onChange={(e) => setFormFacultyId(e.target.value)}
                  >
                    {faculties.map((f) => (
                      <option key={f._id} value={f._id}>{f.user?.firstName} {f.user?.lastName}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Section, batchYear, Semester */}
              <div className="grid grid-cols-3 gap-4">
                <Input
                  label="Section"
                  placeholder="e.g. A"
                  value={formSection}
                  onChange={(e) => setFormSection(e.target.value)}
                />
                <Input
                  label="Batch Year"
                  type="number"
                  placeholder="2026"
                  value={formBatchYear}
                  onChange={(e) => setFormBatchYear(e.target.value)}
                />
                <Input
                  label="Semester"
                  type="number"
                  min="1"
                  max="20"
                  placeholder="1"
                  value={formSemester}
                  onChange={(e) => setFormSemester(e.target.value)}
                />
              </div>

              {/* Day, StartTime, EndTime */}
              <div className="grid grid-cols-3 gap-4">
                <div className="flex flex-col">
                  <label className="text-slate-400 text-sm font-medium mb-1">Day</label>
                  <select
                    className="w-full px-4 py-2.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-100 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500"
                    value={formDay}
                    onChange={(e) => setFormDay(e.target.value)}
                  >
                    {DAYS.map((day) => (
                      <option key={day} value={day}>{day}</option>
                    ))}
                  </select>
                </div>
                <Input
                  label="Start Time"
                  type="text"
                  placeholder="09:00"
                  value={formStartTime}
                  onChange={(e) => setFormStartTime(e.target.value)}
                />
                <Input
                  label="End Time"
                  type="text"
                  placeholder="10:00"
                  value={formEndTime}
                  onChange={(e) => setFormEndTime(e.target.value)}
                />
              </div>

              {/* SessionType and Recurrence */}
              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col">
                  <label className="text-slate-400 text-sm font-medium mb-1">Session Type</label>
                  <select
                    className="w-full px-4 py-2.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-100 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500"
                    value={formSessionType}
                    onChange={(e) => setFormSessionType(e.target.value)}
                  >
                    {SESSION_TYPES.map((type) => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>
                <div className="flex flex-col">
                  <label className="text-slate-400 text-sm font-medium mb-1">Recurrence</label>
                  <select
                    className="w-full px-4 py-2.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-100 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500"
                    value={formRecurrence}
                    onChange={(e) => setFormRecurrence(e.target.value)}
                  >
                    {RECURRENCE_TYPES.map((rec) => (
                      <option key={rec} value={rec}>{rec.replace("_", " ")}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Delivery Mode: Online Switch */}
              <div className="flex items-center gap-2 p-2 bg-slate-800/40 rounded-lg">
                <input
                  type="checkbox"
                  id="formIsOnline"
                  checked={formIsOnline}
                  onChange={(e) => setFormIsOnline(e.target.checked)}
                  className="rounded border-slate-700 bg-slate-900 text-cyan-600 focus:ring-cyan-500 focus:ring-offset-slate-900 h-4 w-4"
                />
                <label htmlFor="formIsOnline" className="text-slate-300 text-sm font-medium select-none cursor-pointer flex items-center gap-1.5">
                  <Video className="w-4 h-4 text-cyan-400" /> This is an Online class
                </label>
              </div>

              {/* Online URL or Location Fields */}
              {formIsOnline ? (
                <Input
                  label="Meeting URL"
                  placeholder="https://zoom.us/j/9876543210"
                  value={formMeetingUrl}
                  onChange={(e) => setFormMeetingUrl(e.target.value)}
                />
              ) : (
                <div className="grid grid-cols-3 gap-2">
                  <Input
                    label="Room"
                    placeholder="e.g. 302"
                    value={formRoom}
                    onChange={(e) => setFormRoom(e.target.value)}
                  />
                  <Input
                    label="Building"
                    placeholder="e.g. Block A"
                    value={formBuilding}
                    onChange={(e) => setFormBuilding(e.target.value)}
                  />
                  <Input
                    label="Campus"
                    placeholder="e.g. Main"
                    value={formCampus}
                    onChange={(e) => setFormCampus(e.target.value)}
                  />
                </div>
              )}

              {/* Effective Dates */}
              <div className="grid grid-cols-2 gap-4">
                <Input
                  label="Effective From"
                  type="date"
                  value={formEffectiveFrom}
                  onChange={(e) => setFormEffectiveFrom(e.target.value)}
                />
                <Input
                  label="Effective To"
                  type="date"
                  value={formEffectiveTo}
                  onChange={(e) => setFormEffectiveTo(e.target.value)}
                />
              </div>

              {/* Status */}
              <div className="flex flex-col">
                <label className="text-slate-400 text-sm font-medium mb-1">Status</label>
                <select
                  className="w-full px-4 py-2.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-100 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500"
                  value={formStatus}
                  onChange={(e) => setFormStatus(e.target.value)}
                >
                  {STATUSES.map((st) => (
                    <option key={st} value={st}>{st}</option>
                  ))}
                </select>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
                <Button type="button" variant="secondary" onClick={() => setIsModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" disabled={submitting}>
                  {submitting ? "Saving..." : "Save"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default TimetablePage;

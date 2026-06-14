import React, { useEffect, useState } from "react";
import { Plus, Edit2, Trash2, Search, BookOpen, User, Calendar, RefreshCw } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "../../components/Card";
import Button from "../../components/Button";
import { Input } from "../../components/Form";
import Alert from "../../components/Alert";
import { courseAllocation, course, faculty, academicTerm } from "../../api/endpoints";

const CourseAllocationsPage = () => {
  const [allocations, setAllocations] = useState([]);
  const [courses, setCourses] = useState([]);
  const [faculties, setFaculties] = useState([]);
  const [terms, setTerms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // Search & Filter
  const [searchTerm, setSearchTerm] = useState("");
  const [filterTerm, setFilterTerm] = useState("");

  // Modal form states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAllocation, setEditingAllocation] = useState(null);
  const [formCourseId, setFormCourseId] = useState("");
  const [formFacultyId, setFormFacultyId] = useState("");
  const [formTermId, setFormTermId] = useState("");
  const [formSection, setFormSection] = useState("");
  const [formError, setFormError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadInitialData();
  }, [filterTerm]);

  const loadInitialData = async () => {
    setLoading(true);
    setError(null);
    try {
      const query = { limit: 100 };
      if (filterTerm) query.academicTerm = filterTerm;

      const [allocRes, coursesRes, facultiesRes, termsRes] = await Promise.all([
        courseAllocation.listAllocations(query),
        course.listCourses({ limit: 100 }),
        faculty.listFaculty({ limit: 100 }),
        academicTerm.listAcademicTerms({ limit: 100 }),
      ]);

      setAllocations(allocRes.data.data || []);
      setCourses(coursesRes.data.data || []);
      setFaculties(facultiesRes.data.data || []);
      
      const loadedTerms = termsRes.data.data || [];
      setTerms(loadedTerms);

      // Pre-select first active term for form
      const activeTerm = loadedTerms.find((t) => t.status === "ACTIVE") || loadedTerms[0];
      if (activeTerm) {
        setFormTermId(activeTerm._id);
      }

      if (coursesRes.data.data?.length > 0) {
        setFormCourseId(coursesRes.data.data[0]._id);
      }
      if (facultiesRes.data.data?.length > 0) {
        setFormFacultyId(facultiesRes.data.data[0]._id);
      }
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load initial data.");
    } finally {
      setLoading(false);
    }
  };

  const loadAllocationsOnly = async () => {
    setLoading(true);
    setError(null);
    try {
      const query = { limit: 100 };
      if (filterTerm) query.academicTerm = filterTerm;
      const res = await courseAllocation.listAllocations(query);
      setAllocations(res.data.data || []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load allocations");
    } finally {
      setLoading(false);
    }
  };

  const openAddModal = () => {
    setEditingAllocation(null);
    setFormSection("");
    setFormError(null);
    if (courses.length > 0) setFormCourseId(courses[0]._id);
    if (faculties.length > 0) setFormFacultyId(faculties[0]._id);
    const activeTerm = terms.find((t) => t.status === "ACTIVE") || terms[0];
    if (activeTerm) setFormTermId(activeTerm._id);
    setIsModalOpen(true);
  };

  const openEditModal = (alloc) => {
    setEditingAllocation(alloc);
    setFormCourseId(alloc.course?._id || alloc.course);
    setFormFacultyId(alloc.faculty?._id || alloc.faculty);
    setFormTermId(alloc.academicTerm?._id || alloc.academicTerm);
    setFormSection(alloc.section);
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleModalSubmit = async (e) => {
    e.preventDefault();
    if (!formCourseId || !formFacultyId || !formTermId || !formSection.trim()) {
      setFormError("All fields are required.");
      return;
    }

    setSubmitting(true);
    setFormError(null);
    try {
      const payload = {
        course: formCourseId,
        faculty: formFacultyId,
        academicTerm: formTermId,
        section: formSection.toUpperCase(),
      };

      if (editingAllocation) {
        await courseAllocation.updateAllocation(editingAllocation._id, {
          faculty: formFacultyId,
          section: formSection.toUpperCase(),
        });
      } else {
        await courseAllocation.createAllocation(payload);
      }
      setIsModalOpen(false);
      loadAllocationsOnly();
    } catch (err) {
      setFormError(err.response?.data?.message || "Operation failed.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this course allocation?")) {
      return;
    }
    try {
      await courseAllocation.deleteAllocation(id);
      loadAllocationsOnly();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete allocation.");
    }
  };

  const filteredAllocations = allocations.filter((alloc) => {
    const courseName = (alloc.course?.title || alloc.course?.name || "").toLowerCase();
    const courseCode = (alloc.course?.code || "").toLowerCase();
    const facultyName = `${alloc.faculty?.user?.firstName || ""} ${alloc.faculty?.user?.lastName || ""}`.toLowerCase();
    const term = searchTerm.toLowerCase();

    return (
      courseName.includes(term) ||
      courseCode.includes(term) ||
      facultyName.includes(term)
    );
  });

  return (
    <div>
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-100 flex items-center gap-2">
            <BookOpen className="w-8 h-8 text-cyan-400" /> Course Allocations
          </h1>
          <p className="text-slate-400 mt-2">Allocate courses and subjects to faculty members for academic sections</p>
        </div>
        <Button variant="primary" className="gap-2" onClick={openAddModal} disabled={courses.length === 0 || faculties.length === 0}>
          <Plus className="w-5 h-5" />
          Allocate Subject
        </Button>
      </div>

      {error && <Alert type="error" className="mb-6">{error}</Alert>}

      {/* Filter and Search Bar */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
        <Card className="md:col-span-2">
          <CardContent className="pt-6">
            <div className="relative">
              <input
                type="text"
                placeholder="Search allocations by course or faculty name..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-slate-950 border border-slate-700 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 text-sm"
              />
              <div className="absolute left-3 top-3 text-slate-500">
                <Search className="w-4 h-4" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="md:col-span-1">
          <CardContent className="pt-6">
            <select
              className="w-full px-4 py-2.5 rounded-lg bg-slate-950 border border-slate-700 text-slate-100 focus:outline-none focus:border-cyan-500"
              value={filterTerm}
              onChange={(e) => setFilterTerm(e.target.value)}
            >
              <option value="">All Academic Terms</option>
              {terms.map((t) => (
                <option key={t._id} value={t._id}>
                  {t.name} {t.status === "ACTIVE" ? "(Active)" : ""}
                </option>
              ))}
            </select>
          </CardContent>
        </Card>
      </div>

      {/* Grid of Allocations */}
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <CardTitle>Subject Allocations</CardTitle>
            <Button variant="secondary" size="sm" onClick={loadAllocationsOnly} className="gap-1.5">
              <RefreshCw className="w-4 h-4" /> Refresh
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-12">
              <div className="w-8 h-8 border-4 border-slate-700 border-t-cyan-500 rounded-full animate-spin mx-auto mb-3" />
              <p className="text-slate-400">Loading allocations...</p>
            </div>
          ) : filteredAllocations.length === 0 ? (
            <div className="text-center py-12 text-slate-500">No course allocations found.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-slate-800 text-xs uppercase font-semibold text-slate-400 tracking-wider">
                    <th className="px-6 py-4">Course</th>
                    <th className="px-6 py-4">Allocated Faculty</th>
                    <th className="px-6 py-4">Term</th>
                    <th className="px-6 py-4">Section</th>
                    <th className="px-6 py-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800 text-slate-300 text-sm">
                  {filteredAllocations.map((alloc) => (
                    <tr key={alloc._id} className="hover:bg-slate-900/40 transition-colors">
                      <td className="px-6 py-4">
                        <div className="font-semibold text-slate-100">{alloc.course?.title || alloc.course?.name || "N/A"}</div>
                        <div className="text-xs text-cyan-400 font-mono mt-0.5">{alloc.course?.code || "N/A"}</div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="font-medium text-slate-100">
                          {alloc.faculty?.user ? `${alloc.faculty.user.firstName} ${alloc.faculty.user.lastName}` : "N/A"}
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5">{alloc.faculty?.user?.email || ""}</div>
                      </td>
                      <td className="px-6 py-4 text-slate-300">{alloc.academicTerm?.name || "N/A"}</td>
                      <td className="px-6 py-4 font-mono font-semibold text-slate-200">Section {alloc.section}</td>
                      <td className="px-6 py-4 text-right space-x-2">
                        <Button variant="secondary" size="sm" onClick={() => openEditModal(alloc)}>
                          <Edit2 className="w-4 h-4" />
                        </Button>
                        <Button variant="danger" size="sm" onClick={() => handleDelete(alloc._id)}>
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Add / Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 border border-slate-800 rounded-xl max-w-md w-full p-6 shadow-2xl">
            <h3 className="text-xl font-bold text-slate-100 mb-4">
              {editingAllocation ? "Edit Allocation" : "Allocate Subject"}
            </h3>
            {formError && <Alert type="error" className="mb-4">{formError}</Alert>}
            <form onSubmit={handleModalSubmit} className="space-y-4">
              
              <div className="flex flex-col">
                <label className="text-slate-400 text-sm font-medium mb-1">Course</label>
                <select
                  className="w-full px-4 py-2.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-100 focus:outline-none focus:border-cyan-500"
                  value={formCourseId}
                  onChange={(e) => setFormCourseId(e.target.value)}
                  disabled={!!editingAllocation}
                >
                  {courses.map((c) => (
                    <option key={c._id} value={c._id}>
                    {c.title || c.name} ({c.code})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col">
                <label className="text-slate-400 text-sm font-medium mb-1">Faculty Coordinator</label>
                <select
                  className="w-full px-4 py-2.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-100 focus:outline-none focus:border-cyan-500"
                  value={formFacultyId}
                  onChange={(e) => setFormFacultyId(e.target.value)}
                >
                  {faculties.map((f) => (
                    <option key={f._id} value={f._id}>
                      {f.user ? `${f.user.firstName} ${f.user.lastName}` : f.employeeId} ({f.employeeId})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col">
                <label className="text-slate-400 text-sm font-medium mb-1">Academic Term</label>
                <select
                  className="w-full px-4 py-2.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-100 focus:outline-none focus:border-cyan-500"
                  value={formTermId}
                  onChange={(e) => setFormTermId(e.target.value)}
                  disabled={!!editingAllocation}
                >
                  {terms.map((t) => (
                    <option key={t._id} value={t._id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>

              <Input
                label="Section"
                value={formSection}
                onChange={(e) => setFormSection(e.target.value.toUpperCase())}
                placeholder="e.g. A"
                disabled={!!editingAllocation}
              />

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
                <Button type="button" variant="secondary" onClick={() => setIsModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" disabled={submitting}>
                  {submitting ? "Saving..." : "Save Allocation"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default CourseAllocationsPage;

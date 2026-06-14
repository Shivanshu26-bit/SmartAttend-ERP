import React, { useEffect, useState } from "react";
import { Plus, Edit2, Trash2, Search } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "../../components/Card";
import Button from "../../components/Button";
import { Input } from "../../components/Form";
import Alert from "../../components/Alert";
import { course, department } from "../../api/endpoints";

const CoursesPage = () => {
  const [courses, setCourses] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");

  // Modal form states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState(null);
  const [formName, setFormName] = useState("");
  const [formCode, setFormCode] = useState("");
  const [formCredits, setFormCredits] = useState(3);
  const [formDeptId, setFormDeptId] = useState("");
  const [formDesc, setFormDesc] = useState("");
  const [formError, setFormError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadInitialData();
  }, []);

  const loadInitialData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [coursesRes, deptsRes] = await Promise.all([
        course.listCourses({ limit: 100, search: searchTerm }),
        department.listDepartments({ limit: 100 }),
      ]);
      setCourses(coursesRes.data.data || []);
      const loadedDepts = deptsRes.data.data || [];
      setDepartments(loadedDepts);
      if (loadedDepts.length > 0) {
        setFormDeptId(loadedDepts[0]._id);
      }
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load data");
    } finally {
      setLoading(false);
    }
  };

  const loadCoursesOnly = async () => {
    setLoading(true);
    setError(null);
    try {
      const coursesRes = await course.listCourses({ limit: 100, search: searchTerm });
      setCourses(coursesRes.data.data || []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load courses");
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    loadCoursesOnly();
  };

  const openAddModal = () => {
    setEditingCourse(null);
    setFormName("");
    setFormCode("");
    setFormCredits(3);
    setFormDesc("");
    setFormError(null);
    if (departments.length > 0) {
      setFormDeptId(departments[0]._id);
    } else {
      setFormDeptId("");
    }
    setIsModalOpen(true);
  };

  const openEditModal = (c) => {
    setEditingCourse(c);
    setFormName(c.title || c.name || "");
    setFormCode(c.code);
    setFormCredits(c.credits || 3);
    setFormDesc(c.description || "");
    setFormDeptId(c.department?._id || c.department || "");
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleModalSubmit = async (e) => {
    e.preventDefault();
    if (!formName.trim() || !formCode.trim() || !formDeptId) {
      setFormError("Name, Code, and Department are required.");
      return;
    }

    setSubmitting(true);
    setFormError(null);
    try {
      const payload = {
        title: formName,
        code: formCode,
        credits: Number(formCredits),
        department: formDeptId,
        description: formDesc,
      };
      if (editingCourse) {
        await course.updateCourse(editingCourse._id, payload);
      } else {
        await course.createCourse(payload);
      }
      setIsModalOpen(false);
      loadCoursesOnly();
    } catch (err) {
      setFormError(err.response?.data?.message || "Operation failed");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this course?")) {
      return;
    }
    try {
      await course.deleteCourse(id);
      loadCoursesOnly();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete course");
    }
  };

  return (
    <div>
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-100">Courses</h1>
          <p className="text-slate-400 mt-2">Manage university courses catalog</p>
        </div>
        <Button variant="primary" className="gap-2" onClick={openAddModal} disabled={departments.length === 0}>
          <Plus className="w-5 h-5" />
          Add Course
        </Button>
      </div>

      {departments.length === 0 && !loading && (
        <Alert type="warning" className="mb-6">
          Please add at least one Department before creating courses.
        </Alert>
      )}

      {error && (
        <Alert type="error" className="mb-6">
          {error}
        </Alert>
      )}

      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Search</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSearch} className="flex gap-4">
            <Input
              placeholder="Search by course name or code..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            <Button type="submit" variant="secondary" className="gap-2">
              <Search className="w-4 h-4" />
              Search
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Courses Catalog</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8">
              <div className="w-8 h-8 border-4 border-slate-700 border-t-cyan-500 rounded-full animate-spin mx-auto mb-3" />
              <p className="text-slate-400">Loading courses...</p>
            </div>
          ) : courses.length === 0 ? (
            <div className="text-center py-8 text-slate-400">No courses found. Add one to populate the catalog.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-800">
                    <th className="px-4 py-3 text-left text-sm font-semibold text-slate-300">Code</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-slate-300">Title</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-slate-300">Department</th>
                    <th className="px-4 py-3 text-center text-sm font-semibold text-slate-300">Credits</th>
                    <th className="px-4 py-3 text-right text-sm font-semibold text-slate-300">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {courses.map((c) => (
                    <tr key={c._id} className="border-b border-slate-800 hover:bg-slate-800/30">
                      <td className="px-4 py-3 font-semibold text-cyan-400">{c.code}</td>
                      <td className="px-4 py-3 text-slate-100">{c.title || c.name}</td>
                      <td className="px-4 py-3 text-slate-400">
                        {c.department?.name || c.department?.code || "-"}
                      </td>
                      <td className="px-4 py-3 text-center text-slate-300">{c.credits}</td>
                      <td className="px-4 py-3 text-right space-x-2">
                        <Button variant="secondary" size="sm" onClick={() => openEditModal(c)}>
                          <Edit2 className="w-4 h-4" />
                        </Button>
                        <Button variant="danger" size="sm" onClick={() => handleDelete(c._id)}>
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

      {/* Modal Dialog */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 border border-slate-800 rounded-xl max-w-md w-full p-6 shadow-2xl">
            <h3 className="text-xl font-bold text-slate-100 mb-4">
              {editingCourse ? "Edit Course" : "Add Course"}
            </h3>
            {formError && <Alert type="error" className="mb-4">{formError}</Alert>}
            <form onSubmit={handleModalSubmit} className="space-y-4">
              <Input
                label="Course Code"
                value={formCode}
                onChange={(e) => setFormCode(e.target.value.toUpperCase())}
                placeholder="e.g. CS101"
                disabled={!!editingCourse}
              />
              <Input
                label="Course Title"
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                placeholder="e.g. Introduction to Programming"
              />
              <div className="flex flex-col">
                <label className="text-slate-400 text-sm font-medium mb-1">Department</label>
                <select
                  className="w-full px-4 py-2.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-100 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500"
                  value={formDeptId}
                  onChange={(e) => setFormDeptId(e.target.value)}
                >
                  {departments.map((dept) => (
                    <option key={dept._id} value={dept._id}>
                      {dept.name} ({dept.code})
                    </option>
                  ))}
                </select>
              </div>
              <Input
                label="Credits"
                type="number"
                min="1"
                max="10"
                value={formCredits}
                onChange={(e) => setFormCredits(e.target.value)}
                placeholder="3"
              />
              <div className="flex flex-col">
                <label className="text-slate-400 text-sm font-medium mb-1">Description</label>
                <textarea
                  className="w-full px-4 py-2.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-100 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500"
                  rows={3}
                  value={formDesc}
                  onChange={(e) => setFormDesc(e.target.value)}
                  placeholder="Details about course curriculum..."
                />
              </div>
              <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
                <Button type="button" variant="secondary" onClick={() => setIsModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" disabled={submitting}>
                  {submitting ? "Submitting..." : "Save"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default CoursesPage;

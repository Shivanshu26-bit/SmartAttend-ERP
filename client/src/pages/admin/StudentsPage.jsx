import React, { useEffect, useState } from "react";
import { Plus, Edit2, Trash2, Search } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "../../components/Card";
import Button from "../../components/Button";
import { Input } from "../../components/Form";
import Alert from "../../components/Alert";
import { student, department, user } from "../../api/endpoints";

const PROGRAM_LEVELS = ["UG", "PG", "PHD", "DIPLOMA"];

const StudentsPage = () => {
  const [students, setStudents] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");

  // Modal form states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);
  const [formRollNumber, setFormRollNumber] = useState("");
  const [formRegNumber, setFormRegNumber] = useState("");
  const [formDeptId, setFormDeptId] = useState("");
  const [formProgName, setFormProgName] = useState("");
  const [formProgCode, setFormProgCode] = useState("");
  const [formProgLevel, setFormProgLevel] = useState("UG");
  const [formBatchYear, setFormBatchYear] = useState(new Date().getFullYear());
  const [formSemester, setFormSemester] = useState(1);
  const [formSection, setFormSection] = useState("A");
  const [formUserId, setFormUserId] = useState("");
  const [formError, setFormError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const limit = 10;

  useEffect(() => {
    loadInitialData();
  }, []);

  const loadInitialData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [studentsRes, deptsRes, usersRes] = await Promise.all([
        student.listStudents({ limit, page: currentPage, search: searchTerm }),
        department.listDepartments({ limit: 100 }),
        user.listUsers({ role: "STUDENT" }),
      ]);
      setStudents(studentsRes.data.data || []);
      setTotalPages(studentsRes.data.pagination?.pages || 1);
      setDepartments(deptsRes.data.data || []);
      setUsers(usersRes.data.data || []);

      if (deptsRes.data.data?.length > 0) {
        setFormDeptId(deptsRes.data.data[0]._id);
      }
      if (usersRes.data.data?.length > 0) {
        setFormUserId(usersRes.data.data[0]._id);
      }
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load initial data");
    } finally {
      setLoading(false);
    }
  };

  const loadStudentsOnly = async (pageToLoad = currentPage) => {
    setLoading(true);
    setError(null);
    try {
      const res = await student.listStudents({ limit, page: pageToLoad, search: searchTerm });
      setStudents(res.data.data || []);
      setTotalPages(res.data.pagination?.pages || 1);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load student catalog");
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    setCurrentPage(1);
    loadStudentsOnly(1);
  };

  const handlePageChange = (newPage) => {
    setCurrentPage(newPage);
    loadStudentsOnly(newPage);
  };

  const openAddModal = () => {
    setEditingStudent(null);
    setFormRollNumber("");
    setFormRegNumber("");
    setFormProgName("");
    setFormProgCode("");
    setFormProgLevel("UG");
    setFormBatchYear(new Date().getFullYear());
    setFormSemester(1);
    setFormSection("A");
    setFormError(null);
    if (departments.length > 0) setFormDeptId(departments[0]._id);
    if (users.length > 0) setFormUserId(users[0]._id);
    setIsModalOpen(true);
  };

  const openEditModal = (s) => {
    setEditingStudent(s);
    setFormRollNumber(s.rollNumber);
    setFormRegNumber(s.registrationNumber);
    setFormDeptId(s.department?._id || s.department || "");
    setFormProgName(s.program?.name || "");
    setFormProgCode(s.program?.code || "");
    setFormProgLevel(s.program?.level || "UG");
    setFormBatchYear(s.batchYear);
    setFormSemester(s.currentSemester);
    setFormSection(s.section || "A");
    setFormUserId(s.user?._id || s.user || "");
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleModalSubmit = async (e) => {
    e.preventDefault();
    if (!formRollNumber.trim() || !formRegNumber.trim() || !formDeptId || !formUserId) {
      setFormError("Roll number, Registration number, Department, and Linked user account are required.");
      return;
    }

    setSubmitting(true);
    setFormError(null);
    try {
      const payload = {
        rollNumber: formRollNumber,
        registrationNumber: formRegNumber,
        department: formDeptId,
        program: {
          name: formProgName || "Bachelor of Technology",
          code: formProgCode || "BTECH",
          level: formProgLevel,
        },
        batchYear: Number(formBatchYear),
        currentSemester: Number(formSemester),
        section: formSection,
        user: formUserId,
      };

      if (editingStudent) {
        await student.updateStudent(editingStudent._id, payload);
      } else {
        await student.createStudent(payload);
      }
      setIsModalOpen(false);
      loadStudentsOnly();
    } catch (err) {
      setFormError(err.response?.data?.message || "Operation failed");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this student profile?")) {
      return;
    }
    try {
      await student.deleteStudent(id);
      loadStudentsOnly();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete student");
    }
  };

  return (
    <div>
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-100">Student Profiles</h1>
          <p className="text-slate-400 mt-2">Manage university student records</p>
        </div>
        <Button
          variant="primary"
          className="gap-2"
          onClick={openAddModal}
          disabled={departments.length === 0 || users.length === 0}
        >
          <Plus className="w-5 h-5" />
          Add Student Profile
        </Button>
      </div>

      {departments.length === 0 && !loading && (
        <Alert type="warning" className="mb-6">
          Please add a Department before creating student profiles.
        </Alert>
      )}

      {users.length === 0 && !loading && (
        <Alert type="warning" className="mb-6">
          Please create a User with role "STUDENT" before creating student profiles.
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
              placeholder="Search by roll number..."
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
          <CardTitle>Student Directory</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8">
              <div className="w-8 h-8 border-4 border-slate-700 border-t-cyan-500 rounded-full animate-spin mx-auto mb-3" />
              <p className="text-slate-400">Loading student profiles...</p>
            </div>
          ) : students.length === 0 ? (
            <div className="text-center py-8 text-slate-400">No student profiles found.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-800">
                    <th className="px-4 py-3 text-left text-sm font-semibold text-slate-300">Roll Number</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-slate-300">Name</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-slate-300">Program</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-slate-300">Semester</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-slate-300">Section</th>
                    <th className="px-4 py-3 text-right text-sm font-semibold text-slate-300">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {students.map((s) => (
                    <tr key={s._id} className="border-b border-slate-800 hover:bg-slate-800/30">
                      <td className="px-4 py-3 font-semibold text-cyan-400">{s.rollNumber}</td>
                      <td className="px-4 py-3 text-slate-100">
                        {s.user?.firstName} {s.user?.lastName}
                      </td>
                      <td className="px-4 py-3 text-slate-300">{s.program?.code} - {s.program?.level}</td>
                      <td className="px-4 py-3 text-slate-400">Sem {s.currentSemester}</td>
                      <td className="px-4 py-3 text-slate-400">Section {s.section || "-"}</td>
                      <td className="px-4 py-3 text-right space-x-2">
                        <Button variant="secondary" size="sm" onClick={() => openEditModal(s)}>
                          <Edit2 className="w-4 h-4" />
                        </Button>
                        <Button variant="danger" size="sm" onClick={() => handleDelete(s._id)}>
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {totalPages > 1 && (
                <div className="flex items-center justify-between border-t border-slate-800 pt-4 mt-4">
                  <span className="text-sm text-slate-400">
                    Page {currentPage} of {totalPages}
                  </span>
                  <div className="flex gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={currentPage <= 1}
                      onClick={() => handlePageChange(currentPage - 1)}
                    >
                      Previous
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={currentPage >= totalPages}
                      onClick={() => handlePageChange(currentPage + 1)}
                    >
                      Next
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Modal Dialog */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 border border-slate-800 rounded-xl max-w-md w-full p-6 shadow-2xl overflow-y-auto max-h-[90vh]">
            <h3 className="text-xl font-bold text-slate-100 mb-4">
              {editingStudent ? "Edit Student Profile" : "Add Student Profile"}
            </h3>
            {formError && <Alert type="error" className="mb-4">{formError}</Alert>}
            <form onSubmit={handleModalSubmit} className="space-y-4">
              <Input
                label="Roll Number"
                value={formRollNumber}
                onChange={(e) => setFormRollNumber(e.target.value.toUpperCase())}
                placeholder="e.g. 2026CS1084"
                disabled={!!editingStudent}
              />

              <Input
                label="Registration Number"
                value={formRegNumber}
                onChange={(e) => setFormRegNumber(e.target.value.toUpperCase())}
                placeholder="e.g. REG-4930129"
                disabled={!!editingStudent}
              />

              <div className="flex flex-col">
                <label className="text-slate-400 text-sm font-medium mb-1">Linked User Account</label>
                <select
                  className="w-full px-4 py-2.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-100 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500"
                  value={formUserId}
                  onChange={(e) => setFormUserId(e.target.value)}
                  disabled={!!editingStudent}
                >
                  {users.map((u) => (
                    <option key={u._id} value={u._id}>
                      {u.firstName} {u.lastName} ({u.email})
                    </option>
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
                  {departments.map((dept) => (
                    <option key={dept._id} value={dept._id}>
                      {dept.name} ({dept.code})
                    </option>
                  ))}
                </select>
              </div>

              <Input
                label="Program Name"
                value={formProgName}
                onChange={(e) => setFormProgName(e.target.value)}
                placeholder="e.g. Bachelor of Technology"
              />

              <Input
                label="Program Code"
                value={formProgCode}
                onChange={(e) => setFormProgCode(e.target.value.toUpperCase())}
                placeholder="e.g. BTECH"
              />

              <div className="flex flex-col">
                <label className="text-slate-400 text-sm font-medium mb-1">Program Level</label>
                <select
                  className="w-full px-4 py-2.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-100 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500"
                  value={formProgLevel}
                  onChange={(e) => setFormProgLevel(e.target.value)}
                >
                  {PROGRAM_LEVELS.map((pl) => (
                    <option key={pl} value={pl}>{pl}</option>
                  ))}
                </select>
              </div>

              <Input
                label="Batch Year"
                type="number"
                value={formBatchYear}
                onChange={(e) => setFormBatchYear(e.target.value)}
                placeholder="2026"
              />

              <Input
                label="Current Semester"
                type="number"
                min="1"
                max="20"
                value={formSemester}
                onChange={(e) => setFormSemester(e.target.value)}
                placeholder="1"
              />

              <Input
                label="Section"
                value={formSection}
                onChange={(e) => setFormSection(e.target.value.toUpperCase())}
                placeholder="e.g. A"
              />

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

export default StudentsPage;

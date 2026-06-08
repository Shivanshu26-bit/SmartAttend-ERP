import React, { useEffect, useState } from "react";
import { Plus, Edit2, Trash2, Search } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "../../components/Card";
import Button from "../../components/Button";
import { Input } from "../../components/Form";
import Alert from "../../components/Alert";
import { faculty, department, user } from "../../api/endpoints";

const DESIGNATIONS = ["PROFESSOR", "ASSOCIATE_PROFESSOR", "ASSISTANT_PROFESSOR", "LECTURER", "VISITING_FACULTY", "LAB_INSTRUCTOR"];
const EMPLOYMENT_TYPES = ["FULL_TIME", "PART_TIME", "CONTRACT", "VISITING"];

const FacultiesPage = () => {
  const [faculties, setFaculties] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");

  // Modal form states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingFaculty, setEditingFaculty] = useState(null);
  const [formEmployeeId, setFormEmployeeId] = useState("");
  const [formDeptId, setFormDeptId] = useState("");
  const [formDesignation, setFormDesignation] = useState("ASSISTANT_PROFESSOR");
  const [formEmpType, setFormEmpType] = useState("FULL_TIME");
  const [formUserId, setFormUserId] = useState("");
  const [formOffice, setFormOffice] = useState("");
  const [formOfficialEmail, setFormOfficialEmail] = useState("");
  const [formPhoneExt, setFormPhoneExt] = useState("");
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
      const [facRes, deptsRes, usersRes] = await Promise.all([
        faculty.listFaculty({ limit, page: currentPage, search: searchTerm }),
        department.listDepartments({ limit: 100 }),
        user.listUsers({ role: "FACULTY" }),
      ]);
      setFaculties(facRes.data.data || []);
      setTotalPages(facRes.data.pagination?.pages || 1);
      setDepartments(deptsRes.data.data || []);
      setUsers(usersRes.data.data || []);
      
      if (deptsRes.data.data?.length > 0) {
        setFormDeptId(deptsRes.data.data[0]._id);
      }
      if (usersRes.data.data?.length > 0) {
        setFormUserId(usersRes.data.data[0]._id);
      }
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load data");
    } finally {
      setLoading(false);
    }
  };

  const loadFacultiesOnly = async (pageToLoad = currentPage) => {
    setLoading(true);
    setError(null);
    try {
      const res = await faculty.listFaculty({ limit, page: pageToLoad, search: searchTerm });
      setFaculties(res.data.data || []);
      setTotalPages(res.data.pagination?.pages || 1);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load faculty profiles");
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    setCurrentPage(1);
    loadFacultiesOnly(1);
  };

  const handlePageChange = (newPage) => {
    setCurrentPage(newPage);
    loadFacultiesOnly(newPage);
  };

  const openAddModal = () => {
    setEditingFaculty(null);
    setFormEmployeeId("");
    setFormDesignation("ASSISTANT_PROFESSOR");
    setFormEmpType("FULL_TIME");
    setFormOffice("");
    setFormOfficialEmail("");
    setFormPhoneExt("");
    setFormError(null);
    if (departments.length > 0) setFormDeptId(departments[0]._id);
    if (users.length > 0) setFormUserId(users[0]._id);
    setIsModalOpen(true);
  };

  const openEditModal = (f) => {
    setEditingFaculty(f);
    setFormEmployeeId(f.employeeId);
    setFormDeptId(f.department?._id || f.department || "");
    setFormDesignation(f.designation);
    setFormEmpType(f.employmentType || "FULL_TIME");
    setFormUserId(f.user?._id || f.user || "");
    setFormOffice(f.officeLocation || "");
    setFormOfficialEmail(f.officialEmail || "");
    setFormPhoneExt(f.phoneExtension || "");
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleModalSubmit = async (e) => {
    e.preventDefault();
    if (!formEmployeeId.trim() || !formDeptId || !formUserId) {
      setFormError("Employee ID, Department, and Linked User account are required.");
      return;
    }

    setSubmitting(true);
    setFormError(null);
    try {
      const payload = {
        employeeId: formEmployeeId,
        department: formDeptId,
        designation: formDesignation,
        employmentType: formEmpType,
        user: formUserId,
        officeLocation: formOffice,
        officialEmail: formOfficialEmail,
        phoneExtension: formPhoneExt,
      };

      if (editingFaculty) {
        await faculty.updateFaculty(editingFaculty._id, payload);
      } else {
        await faculty.createFaculty(payload);
      }
      setIsModalOpen(false);
      loadFacultiesOnly();
    } catch (err) {
      setFormError(err.response?.data?.message || "Operation failed");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this faculty profile?")) {
      return;
    }
    try {
      await faculty.deleteFaculty(id);
      loadFacultiesOnly();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete faculty");
    }
  };

  return (
    <div>
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-100">Faculty Profiles</h1>
          <p className="text-slate-400 mt-2">Manage university faculty records</p>
        </div>
        <Button
          variant="primary"
          className="gap-2"
          onClick={openAddModal}
          disabled={departments.length === 0 || users.length === 0}
        >
          <Plus className="w-5 h-5" />
          Add Faculty Profile
        </Button>
      </div>

      {departments.length === 0 && !loading && (
        <Alert type="warning" className="mb-6">
          Please add a Department before creating faculty profiles.
        </Alert>
      )}

      {users.length === 0 && !loading && (
        <Alert type="warning" className="mb-6">
          Please create a User with role "FACULTY" before creating faculty profiles.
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
              placeholder="Search by employee ID..."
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
          <CardTitle>Faculty Directory</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8">
              <div className="w-8 h-8 border-4 border-slate-700 border-t-cyan-500 rounded-full animate-spin mx-auto mb-3" />
              <p className="text-slate-400">Loading faculty profiles...</p>
            </div>
          ) : faculties.length === 0 ? (
            <div className="text-center py-8 text-slate-400">No faculty profiles found.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-800">
                    <th className="px-4 py-3 text-left text-sm font-semibold text-slate-300">Employee ID</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-slate-300">Name</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-slate-300">Designation</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-slate-300">Department</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-slate-300">Type</th>
                    <th className="px-4 py-3 text-right text-sm font-semibold text-slate-300">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {faculties.map((f) => (
                    <tr key={f._id} className="border-b border-slate-800 hover:bg-slate-800/30">
                      <td className="px-4 py-3 font-semibold text-cyan-400">{f.employeeId}</td>
                      <td className="px-4 py-3 text-slate-100">
                        {f.user?.firstName} {f.user?.lastName}
                      </td>
                      <td className="px-4 py-3 text-slate-300">{f.designation}</td>
                      <td className="px-4 py-3 text-slate-400">{f.department?.name || "-"}</td>
                      <td className="px-4 py-3 text-slate-400">{f.employmentType}</td>
                      <td className="px-4 py-3 text-right space-x-2">
                        <Button variant="secondary" size="sm" onClick={() => openEditModal(f)}>
                          <Edit2 className="w-4 h-4" />
                        </Button>
                        <Button variant="danger" size="sm" onClick={() => handleDelete(f._id)}>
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
              {editingFaculty ? "Edit Faculty Profile" : "Add Faculty Profile"}
            </h3>
            {formError && <Alert type="error" className="mb-4">{formError}</Alert>}
            <form onSubmit={handleModalSubmit} className="space-y-4">
              <Input
                label="Employee ID"
                value={formEmployeeId}
                onChange={(e) => setFormEmployeeId(e.target.value.toUpperCase())}
                placeholder="e.g. FAC-0012"
                disabled={!!editingFaculty}
              />
              
              <div className="flex flex-col">
                <label className="text-slate-400 text-sm font-medium mb-1">Linked User Account</label>
                <select
                  className="w-full px-4 py-2.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-100 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500"
                  value={formUserId}
                  onChange={(e) => setFormUserId(e.target.value)}
                  disabled={!!editingFaculty}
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

              <div className="flex flex-col">
                <label className="text-slate-400 text-sm font-medium mb-1">Designation</label>
                <select
                  className="w-full px-4 py-2.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-100 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500"
                  value={formDesignation}
                  onChange={(e) => setFormDesignation(e.target.value)}
                >
                  {DESIGNATIONS.map((d) => (
                    <option key={d} value={d}>{d.replace("_", " ")}</option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col">
                <label className="text-slate-400 text-sm font-medium mb-1">Employment Type</label>
                <select
                  className="w-full px-4 py-2.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-100 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500"
                  value={formEmpType}
                  onChange={(e) => setFormEmpType(e.target.value)}
                >
                  {EMPLOYMENT_TYPES.map((et) => (
                    <option key={et} value={et}>{et.replace("_", " ")}</option>
                  ))}
                </select>
              </div>

              <Input
                label="Office Location"
                value={formOffice}
                onChange={(e) => setFormOffice(e.target.value)}
                placeholder="e.g. Block A, Room 302"
              />

              <Input
                label="Official Email"
                value={formOfficialEmail}
                onChange={(e) => setFormOfficialEmail(e.target.value)}
                placeholder="e.g. professor.name@university.edu"
              />

              <Input
                label="Phone Extension"
                value={formPhoneExt}
                onChange={(e) => setFormPhoneExt(e.target.value)}
                placeholder="e.g. 5431"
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

export default FacultiesPage;

import React, { useEffect, useState } from "react";
import { Plus, Edit2, Trash2, Search } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "../../components/Card";
import Button from "../../components/Button";
import { Input } from "../../components/Form";
import Alert from "../../components/Alert";
import { department } from "../../api/endpoints";

const DepartmentsPage = () => {
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");

  // Modal form states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingDept, setEditingDept] = useState(null);
  const [formName, setFormName] = useState("");
  const [formCode, setFormCode] = useState("");
  const [formDesc, setFormDesc] = useState("");
  const [formError, setFormError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadDepartments();
  }, []);

  const loadDepartments = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await department.listDepartments({ limit: 100, search: searchTerm });
      setDepartments(response.data.data || []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load departments");
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    loadDepartments();
  };

  const openAddModal = () => {
    setEditingDept(null);
    setFormName("");
    setFormCode("");
    setFormDesc("");
    setFormError(null);
    setIsModalOpen(true);
  };

  const openEditModal = (dept) => {
    setEditingDept(dept);
    setFormName(dept.name);
    setFormCode(dept.code);
    setFormDesc(dept.description || "");
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleModalSubmit = async (e) => {
    e.preventDefault();
    if (!formName.trim() || !formCode.trim()) {
      setFormError("Name and Code are required.");
      return;
    }

    setSubmitting(true);
    setFormError(null);
    try {
      const payload = { name: formName, code: formCode, description: formDesc };
      if (editingDept) {
        await department.updateDepartment(editingDept._id, payload);
      } else {
        await department.createDepartment(payload);
      }
      setIsModalOpen(false);
      loadDepartments();
    } catch (err) {
      setFormError(err.response?.data?.message || "Operation failed");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this department?")) {
      return;
    }
    try {
      await department.deleteDepartment(id);
      loadDepartments();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete department");
    }
  };

  return (
    <div>
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-100">Departments</h1>
          <p className="text-slate-400 mt-2">Manage university academic departments</p>
        </div>
        <Button variant="primary" className="gap-2" onClick={openAddModal}>
          <Plus className="w-5 h-5" />
          Add Department
        </Button>
      </div>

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
              placeholder="Search by name or code..."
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
          <CardTitle>Departments List</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8">
              <div className="w-8 h-8 border-4 border-slate-700 border-t-cyan-500 rounded-full animate-spin mx-auto mb-3" />
              <p className="text-slate-400">Loading departments...</p>
            </div>
          ) : departments.length === 0 ? (
            <div className="text-center py-8 text-slate-400">No departments found. Add one to get started.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-800">
                    <th className="px-4 py-3 text-left text-sm font-semibold text-slate-300">Code</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-slate-300">Name</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-slate-300">Description</th>
                    <th className="px-4 py-3 text-right text-sm font-semibold text-slate-300">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {departments.map((dept) => (
                    <tr key={dept._id} className="border-b border-slate-800 hover:bg-slate-800/30">
                      <td className="px-4 py-3 font-semibold text-cyan-400">{dept.code}</td>
                      <td className="px-4 py-3 text-slate-100">{dept.name}</td>
                      <td className="px-4 py-3 text-slate-400">{dept.description || "-"}</td>
                      <td className="px-4 py-3 text-right space-x-2">
                        <Button variant="secondary" size="sm" onClick={() => openEditModal(dept)}>
                          <Edit2 className="w-4 h-4" />
                        </Button>
                        <Button variant="danger" size="sm" onClick={() => handleDelete(dept._id)}>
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
              {editingDept ? "Edit Department" : "Add Department"}
            </h3>
            {formError && <Alert type="error" className="mb-4">{formError}</Alert>}
            <form onSubmit={handleModalSubmit} className="space-y-4">
              <Input
                label="Department Code"
                value={formCode}
                onChange={(e) => setFormCode(e.target.value.toUpperCase())}
                placeholder="e.g. CSE"
                disabled={!!editingDept}
              />
              <Input
                label="Department Name"
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                placeholder="e.g. Computer Science Engineering"
              />
              <div className="flex flex-col">
                <label className="text-slate-400 text-sm font-medium mb-1">Description</label>
                <textarea
                  className="w-full px-4 py-2.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-100 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500"
                  rows={3}
                  value={formDesc}
                  onChange={(e) => setFormDesc(e.target.value)}
                  placeholder="Details about the department..."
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

export default DepartmentsPage;

import React, { useEffect, useState } from "react";
import { Plus, Edit2, Trash2, Search, Mail, Phone, Shield, Lock, CheckCircle, Ban } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "../../components/Card";
import Button from "../../components/Button";
import { Input } from "../../components/Form";
import Alert from "../../components/Alert";
import { user, auth } from "../../api/endpoints";

const ROLES = ["ADMIN", "FACULTY", "STUDENT"];
const STATUSES = ["ACTIVE", "PENDING", "SUSPENDED", "ARCHIVED"];

const roleBadge = (role) => {
  const map = {
    ADMIN: "bg-purple-600/20 text-purple-400 border border-purple-600/30",
    FACULTY: "bg-cyan-600/20 text-cyan-400 border border-cyan-600/30",
    STUDENT: "bg-green-600/20 text-green-400 border border-green-600/30",
  };
  return map[role] || "bg-slate-700/50 text-slate-400";
};

const statusBadge = (status) => {
  const map = {
    ACTIVE: "bg-green-600/20 text-green-400 border border-green-600/30",
    PENDING: "bg-yellow-600/20 text-yellow-400 border border-yellow-600/30",
    SUSPENDED: "bg-red-600/20 text-red-400 border border-red-600/30",
    ARCHIVED: "bg-slate-700/50 text-slate-400 border border-slate-700/30",
  };
  return map[status] || "bg-slate-700/50 text-slate-400";
};

const UsersPage = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterRole, setFilterRole] = useState("");

  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const limit = 10;

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [formFirstName, setFormFirstName] = useState("");
  const [formLastName, setFormLastName] = useState("");
  const [formEmail, setFormEmail] = useState("");
  const [formPhone, setFormPhone] = useState("");
  const [formRole, setFormRole] = useState("STUDENT");
  const [formPassword, setFormPassword] = useState("");
  const [formStatus, setFormStatus] = useState("ACTIVE");
  const [formError, setFormError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setCurrentPage(1);
    loadUsers(1);
  }, [filterRole]);

  const loadUsers = async (pageToLoad = currentPage) => {
    setLoading(true);
    setError(null);
    try {
      const query = { limit, page: pageToLoad };
      if (filterRole) query.role = filterRole;
      if (searchTerm) query.search = searchTerm;
      const res = await user.listUsers(query);
      setUsers(res.data.data || []);
      setTotalPages(res.data.pagination?.pages || 1);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load users");
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    setCurrentPage(1);
    loadUsers(1);
  };

  const handlePageChange = (newPage) => {
    setCurrentPage(newPage);
    loadUsers(newPage);
  };

  const handleToggleStatus = async (u) => {
    setError(null);
    setSuccessMsg(null);
    const newStatus = u.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE";
    try {
      await user.updateUser(u._id, { status: newStatus });
      setSuccessMsg(`User status updated to ${newStatus} successfully.`);
      loadUsers();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to toggle user status");
    }
  };

  const handlePasswordReset = async (u) => {
    if (!window.confirm(`Send a password reset email to ${u.email}?`)) {
      return;
    }
    setError(null);
    setSuccessMsg(null);
    try {
      await auth.requestPasswordReset(u.email);
      setSuccessMsg(`Password reset request sent for ${u.email} successfully.`);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to request password reset");
    }
  };

  const openAddModal = () => {
    setEditingUser(null);
    setFormFirstName("");
    setFormLastName("");
    setFormEmail("");
    setFormPhone("");
    setFormRole("STUDENT");
    setFormPassword("");
    setFormStatus("ACTIVE");
    setFormError(null);
    setIsModalOpen(true);
  };

  const openEditModal = (u) => {
    setEditingUser(u);
    setFormFirstName(u.firstName || "");
    setFormLastName(u.lastName || "");
    setFormEmail(u.email || "");
    setFormPhone(u.phone || "");
    setFormRole(u.role || "STUDENT");
    setFormPassword("");
    setFormStatus(u.status || "ACTIVE");
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleModalSubmit = async (e) => {
    e.preventDefault();
    if (!formFirstName.trim() || !formLastName.trim() || !formEmail.trim() || !formRole) {
      setFormError("First name, last name, email, and role are required.");
      return;
    }
    if (!editingUser && !formPassword.trim()) {
      setFormError("Password is required when creating a new user.");
      return;
    }

    setSubmitting(true);
    setFormError(null);
    try {
      const payload = {
        firstName: formFirstName,
        lastName: formLastName,
        email: formEmail,
        phone: formPhone || undefined,
        role: formRole,
        status: formStatus,
      };
      if (formPassword.trim()) {
        payload.password = formPassword;
      }

      if (editingUser) {
        await user.updateUser(editingUser._id, payload);
      } else {
        await user.createUser(payload);
      }
      setIsModalOpen(false);
      loadUsers();
    } catch (err) {
      setFormError(err.response?.data?.message || "Operation failed");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this user? This cannot be undone.")) return;
    try {
      await user.deleteUser(id);
      loadUsers();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete user");
    }
  };

  return (
    <div>
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-100">User Management</h1>
          <p className="text-slate-400 mt-2">Manage all system user accounts</p>
        </div>
        <Button variant="primary" className="gap-2" onClick={openAddModal}>
          <Plus className="w-5 h-5" />
          Add User
        </Button>
      </div>

      {successMsg && (
        <Alert type="success" className="mb-6">
          {successMsg}
        </Alert>
      )}

      {error && (
        <Alert type="error" className="mb-6">
          {error}
        </Alert>
      )}

      {/* Filters */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Search & Filter</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSearch} className="flex flex-wrap gap-4">
            <div className="flex-1 min-w-[200px]">
              <Input
                placeholder="Search by name or email..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <select
              className="px-4 py-2.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-100 focus:outline-none focus:border-cyan-500"
              value={filterRole}
              onChange={(e) => setFilterRole(e.target.value)}
            >
              <option value="">All Roles</option>
              {ROLES.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
            <Button type="submit" variant="secondary" className="gap-2">
              <Search className="w-4 h-4" />
              Search
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Users Table */}
      <Card>
        <CardHeader>
          <CardTitle>
            Users
            {users.length > 0 && (
              <span className="ml-2 text-sm font-normal text-slate-400">({users.length} total)</span>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-12">
              <div className="w-8 h-8 border-4 border-slate-700 border-t-cyan-500 rounded-full animate-spin mx-auto mb-3" />
              <p className="text-slate-400">Loading users...</p>
            </div>
          ) : users.length === 0 ? (
            <div className="text-center py-12 text-slate-400">
              <Shield className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p>No users found.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-800">
                    <th className="px-4 py-3 text-left text-sm font-semibold text-slate-300">Name</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-slate-300">Email</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-slate-300">Phone</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-slate-300">Role</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-slate-300">Status</th>
                    <th className="px-4 py-3 text-right text-sm font-semibold text-slate-300">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u._id} className="border-b border-slate-800 hover:bg-slate-800/30">
                      <td className="px-4 py-3 text-slate-100 font-medium">
                        {u.firstName} {u.lastName}
                      </td>
                      <td className="px-4 py-3 text-slate-400">
                        <span className="flex items-center gap-1.5">
                          <Mail className="w-3.5 h-3.5 shrink-0" />
                          {u.email}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-400">
                        {u.phone ? (
                          <span className="flex items-center gap-1.5">
                            <Phone className="w-3.5 h-3.5 shrink-0" />
                            {u.phone}
                          </span>
                        ) : (
                          <span className="text-slate-600">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${roleBadge(u.role)}`}>
                          {u.role}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${statusBadge(u.status)}`}>
                          {u.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right space-x-2">
                        <Button
                          variant="secondary"
                          size="sm"
                          title={u.status === "ACTIVE" ? "Suspend User" : "Activate User"}
                          onClick={() => handleToggleStatus(u)}
                        >
                          {u.status === "ACTIVE" ? (
                            <Ban className="w-4 h-4 text-amber-500" />
                          ) : (
                            <CheckCircle className="w-4 h-4 text-green-500" />
                          )}
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          title="Reset Password"
                          onClick={() => handlePasswordReset(u)}
                        >
                          <Lock className="w-4 h-4 text-indigo-400" />
                        </Button>
                        <Button variant="secondary" size="sm" onClick={() => openEditModal(u)}>
                          <Edit2 className="w-4 h-4" />
                        </Button>
                        <Button variant="danger" size="sm" onClick={() => handleDelete(u._id)}>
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

      {/* Create / Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 border border-slate-800 rounded-xl max-w-md w-full p-6 shadow-2xl overflow-y-auto max-h-[90vh]">
            <h3 className="text-xl font-bold text-slate-100 mb-4">
              {editingUser ? "Edit User" : "Add User"}
            </h3>
            {formError && <Alert type="error" className="mb-4">{formError}</Alert>}
            <form onSubmit={handleModalSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <Input
                  label="First Name"
                  value={formFirstName}
                  onChange={(e) => setFormFirstName(e.target.value)}
                  placeholder="Jane"
                />
                <Input
                  label="Last Name"
                  value={formLastName}
                  onChange={(e) => setFormLastName(e.target.value)}
                  placeholder="Doe"
                />
              </div>

              <Input
                label="Email"
                type="email"
                value={formEmail}
                onChange={(e) => setFormEmail(e.target.value)}
                placeholder="jane.doe@university.edu"
                disabled={!!editingUser}
              />

              <Input
                label="Phone (optional)"
                value={formPhone}
                onChange={(e) => setFormPhone(e.target.value)}
                placeholder="+91 98765 43210"
              />

              <div className="flex flex-col">
                <label className="text-slate-400 text-sm font-medium mb-1">Role</label>
                <select
                  className="w-full px-4 py-2.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-100 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500"
                  value={formRole}
                  onChange={(e) => setFormRole(e.target.value)}
                  disabled={!!editingUser}
                >
                  {ROLES.map((r) => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col">
                <label className="text-slate-400 text-sm font-medium mb-1">Status</label>
                <select
                  className="w-full px-4 py-2.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-100 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500"
                  value={formStatus}
                  onChange={(e) => setFormStatus(e.target.value)}
                >
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>

              <Input
                label={editingUser ? "New Password (leave blank to keep)" : "Password"}
                type="password"
                value={formPassword}
                onChange={(e) => setFormPassword(e.target.value)}
                placeholder={editingUser ? "Leave blank to keep current" : "Min 8 characters"}
              />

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

export default UsersPage;

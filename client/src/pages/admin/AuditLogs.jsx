import React, { useState, useEffect } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "../../components/Card";
import Button from "../../components/Button";
import Alert from "../../components/Alert";
import { Input } from "../../components/Form";
import apiClient from "../../api/client";
import { ShieldAlert, Search, Eye, X, RefreshCw, Calendar } from "lucide-react";

const AuditLogs = () => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedLog, setSelectedLog] = useState(null);

  // Filters
  const [actorEmail, setActorEmail] = useState("");
  const [actionFilter, setActionFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    loadAuditLogs();
  }, [page, actionFilter, statusFilter]);

  const loadAuditLogs = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = {
        page,
        limit: 15,
        action: actionFilter || undefined,
        status: statusFilter || undefined,
        actorEmail: actorEmail || undefined,
      };
      
      const res = await apiClient.get("/audit-logs", { params });
      setLogs(res.data?.data || []);
      setTotalPages(res.data?.pagination?.pages || 1);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load audit logs.");
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "SUCCESS":
        return "bg-green-500/10 text-green-400 border border-green-500/20";
      case "FAILURE":
        return "bg-red-500/10 text-red-400 border border-red-500/20";
      case "DENIED":
        return "bg-amber-500/10 text-amber-400 border border-amber-500/20";
      default:
        return "bg-slate-500/10 text-slate-400 border border-slate-500/20";
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    loadAuditLogs();
  };

  return (
    <div className="relative">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-100 flex items-center gap-2">
            <ShieldAlert className="w-8 h-8 text-cyan-400" /> Audit Log Viewer
          </h1>
          <p className="text-slate-400 mt-1">Review system logs, logins, actions, and administrative activities</p>
        </div>
        <Button onClick={loadAuditLogs} variant="secondary" className="flex items-center gap-2">
          <RefreshCw className="w-4 h-4" /> Refresh
        </Button>
      </div>

      {/* Filter Controls */}
      <Card className="border border-slate-800 bg-slate-900/40 mb-6">
        <CardContent className="pt-6">
          <form onSubmit={handleSearchSubmit} className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
            <div>
              <Input
                label="Actor Email"
                placeholder="search by email..."
                value={actorEmail}
                onChange={(e) => setActorEmail(e.target.value)}
                className="mb-0"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Action Type</label>
              <select
                value={actionFilter}
                onChange={(e) => setActionFilter(e.target.value)}
                className="w-full px-4 py-2.5 rounded-lg bg-slate-950 border border-slate-700 text-slate-100 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 text-sm"
              >
                <option value="">All Actions</option>
                <option value="auth.login">Login</option>
                <option value="auth.logout">Logout</option>
                <option value="session.create">Session Create</option>
                <option value="session.open">Session Open</option>
                <option value="session.close">Session Close</option>
                <option value="attendance.create">Attendance Create</option>
                <option value="od.submit">OD Submit</option>
                <option value="course.create">Course Create</option>
                <option value="course.update">Course Update</option>
                <option value="course.delete">Course Delete</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Status</label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full px-4 py-2.5 rounded-lg bg-slate-950 border border-slate-700 text-slate-100 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 text-sm"
              >
                <option value="">All Statuses</option>
                <option value="SUCCESS">Success</option>
                <option value="FAILURE">Failure</option>
                <option value="DENIED">Denied</option>
              </select>
            </div>
            <div>
              <Button type="submit" variant="primary" className="w-full">
                <Search className="w-4 h-4 mr-2" /> Search Logs
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {error && <Alert type="error" className="mb-6">{error}</Alert>}

      {loading ? (
        <Card className="border border-slate-800 bg-slate-900/40">
          <CardContent className="py-16 text-center">
            <div className="w-10 h-10 border-4 border-slate-800 border-t-cyan-500 rounded-full animate-spin mx-auto mb-4" />
            <p className="text-slate-400">Loading audit logs...</p>
          </CardContent>
        </Card>
      ) : logs.length === 0 ? (
        <Card className="border border-slate-800 bg-slate-900/40">
          <CardContent className="py-16 text-center">
            <Calendar className="w-12 h-12 text-slate-600 mx-auto mb-4" />
            <p className="text-slate-300 font-medium text-lg">No logs found</p>
            <p className="text-slate-500 text-sm mt-1 max-w-md mx-auto">
              We couldn't find any audit logs matching your current filters.
            </p>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-950/40">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-900/80 text-slate-300 border-b border-slate-800 text-xs font-semibold uppercase tracking-wider">
                  <th className="px-6 py-4">Actor</th>
                  <th className="px-6 py-4">Action</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4">Description</th>
                  <th className="px-6 py-4">Timestamp</th>
                  <th className="px-6 py-4 text-right">Inspect</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 text-slate-300 text-sm">
                {logs.map((log) => (
                  <tr key={log._id} className="hover:bg-slate-900/40 transition-colors">
                    <td className="px-6 py-4">
                      <div className="font-semibold text-slate-100">
                        {log.actor ? `${log.actor.firstName} ${log.actor.lastName || ""}` : "System / Unauthenticated"}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">{log.actorEmail || "N/A"}</div>
                    </td>
                    <td className="px-6 py-4 font-mono text-xs text-cyan-400">{log.action}</td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-0.5 text-xs font-semibold rounded-full uppercase ${getStatusColor(log.status)}`}>
                        {log.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 max-w-xs truncate">{log.message}</td>
                    <td className="px-6 py-4 text-xs text-slate-400">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button
                        onClick={() => setSelectedLog(log)}
                        className="text-cyan-400 hover:text-cyan-300 hover:bg-slate-800/40 p-2 rounded-lg transition-all"
                        title="View Details"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="flex justify-between items-center mt-6">
            <span className="text-sm text-slate-400">Page {page} of {totalPages}</span>
            <div className="flex gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setPage((p) => Math.max(p - 1, 1))}
                disabled={page === 1}
              >
                Previous
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setPage((p) => Math.min(p + 1, totalPages))}
                disabled={page === totalPages}
              >
                Next
              </Button>
            </div>
          </div>
        </>
      )}

      {/* Details Inspect Drawer */}
      {selectedLog && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex justify-end z-50 animate-fade-in">
          <div className="absolute inset-0" onClick={() => setSelectedLog(null)} />
          <div className="relative w-full max-w-xl bg-slate-900 h-full border-l border-slate-800 shadow-2xl p-6 overflow-y-auto flex flex-col justify-between z-10 transition-transform">
            <div>
              <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-6">
                <h3 className="text-xl font-bold text-slate-100 flex items-center gap-2">
                  <ShieldAlert className="w-5 h-5 text-cyan-400" /> Log Metadata Inspector
                </h3>
                <button
                  onClick={() => setSelectedLog(null)}
                  className="text-slate-400 hover:text-slate-200 p-1 bg-slate-800/50 hover:bg-slate-800 rounded-lg transition-all"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-6 text-sm">
                <div>
                  <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Action</h4>
                  <p className="text-slate-100 font-mono text-cyan-400">{selectedLog.action}</p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Actor Role</h4>
                    <p className="text-slate-200 font-medium">{selectedLog.actorRole || "N/A"}</p>
                  </div>
                  <div>
                    <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">IP Address</h4>
                    <p className="text-slate-200 font-medium">{selectedLog.ipAddress || "N/A"}</p>
                  </div>
                </div>

                <div>
                  <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">User Agent</h4>
                  <p className="text-slate-300 font-mono text-xs bg-slate-950/40 p-2 rounded border border-slate-800">
                    {selectedLog.userAgent || "N/A"}
                  </p>
                </div>

                <div>
                  <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Request ID</h4>
                  <p className="text-slate-300 font-mono text-xs">{selectedLog.requestId || "N/A"}</p>
                </div>

                <div>
                  <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Target Entity</h4>
                  <p className="text-slate-200 font-medium">
                    Type: <span className="font-semibold">{selectedLog.entityType}</span> 
                    {selectedLog.entityId && ` (ID: ${selectedLog.entityId})`}
                  </p>
                </div>

                <div>
                  <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Message Description</h4>
                  <p className="text-slate-300 bg-slate-950/40 p-3 rounded-lg border border-slate-800/60 leading-relaxed">
                    {selectedLog.message}
                  </p>
                </div>

                {selectedLog.before && (
                  <div>
                    <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">State: Before</h4>
                    <pre className="text-xs text-slate-400 bg-slate-950/40 p-3 rounded overflow-x-auto border border-slate-800 max-h-40">
                      {JSON.stringify(selectedLog.before, null, 2)}
                    </pre>
                  </div>
                )}

                {selectedLog.after && (
                  <div>
                    <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">State: After</h4>
                    <pre className="text-xs text-slate-400 bg-slate-950/40 p-3 rounded overflow-x-auto border border-slate-800 max-h-40">
                      {JSON.stringify(selectedLog.after, null, 2)}
                    </pre>
                  </div>
                )}
              </div>
            </div>

            <div className="border-t border-slate-800 pt-4 mt-6">
              <Button onClick={() => setSelectedLog(null)} variant="secondary" className="w-full">
                Close Inspector
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AuditLogs;

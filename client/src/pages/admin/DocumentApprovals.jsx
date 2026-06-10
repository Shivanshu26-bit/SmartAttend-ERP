import React, { useEffect, useState } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "../../components/Card";
import Button from "../../components/Button";
import { Input } from "../../components/Form";
import Alert from "../../components/Alert";
import { documents } from "../../api/endpoints";
import { FileText, CheckCircle, XCircle, Settings, Edit, RefreshCw } from "lucide-react";

const DocumentApprovals = () => {
  const [requests, setRequests] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  // Active Tab
  const [activeTab, setActiveTab] = useState("requests"); // "requests" | "templates"

  // Rejection Modal state
  const [rejectId, setRejectId] = useState(null);
  const [rejectReason, setRejectReason] = useState("");

  // Edit Template state
  const [editTemplate, setEditTemplate] = useState(null);
  const [tempTitle, setTempTitle] = useState("");
  const [tempBody, setTempBody] = useState("");
  const [tempSig, setTempSig] = useState("");

  useEffect(() => {
    loadAll();
  }, []);

  const loadAll = async () => {
    setLoading(true);
    setError(null);
    try {
      const [reqsRes, tempsRes] = await Promise.all([
        documents.getRequests(),
        documents.getTemplates(),
      ]);
      setRequests(reqsRes.data.data || []);
      setTemplates(tempsRes.data.data || []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load document administration resources.");
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (id) => {
    setError(null);
    setSuccess(null);
    try {
      await documents.approveRequest(id);
      setSuccess("Document approved and certificate generated successfully.");
      loadAll();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to approve request.");
    }
  };

  const handleRejectSubmit = async (e) => {
    e.preventDefault();
    if (!rejectReason.trim()) return;

    setError(null);
    setSuccess(null);
    try {
      await documents.rejectRequest(rejectId, {
        rejectionReason: rejectReason.trim(),
      });
      setSuccess("Document request rejected.");
      setRejectId(null);
      setRejectReason("");
      loadAll();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to reject request.");
    }
  };

  const handleEditTemplateClick = (tpl) => {
    setEditTemplate(tpl);
    setTempTitle(tpl.title);
    setTempBody(tpl.bodyTemplate);
    setTempSig(tpl.signatureName || "");
  };

  const handleSaveTemplateSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    try {
      await documents.saveTemplate({
        type: editTemplate.type,
        title: tempTitle,
        bodyTemplate: tempBody,
        signatureName: tempSig,
      });
      setSuccess("Template configuration updated successfully.");
      setEditTemplate(null);
      loadAll();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save template.");
    }
  };

  return (
    <div>
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-100 flex items-center gap-2">
            <FileText className="w-8 h-8 text-cyan-400" /> Certificate Administration
          </h1>
          <p className="text-slate-400 mt-2">Manage student official letter requests and edit dynamic certificates template bodies</p>
        </div>
        <Button variant="secondary" onClick={loadAll} disabled={loading}>
          <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
        </Button>
      </div>

      {success && <Alert type="success" className="mb-6">{success}</Alert>}
      {error && <Alert type="error" className="mb-6">{error}</Alert>}

      {/* Tabs */}
      <div className="flex border-b border-slate-800 mb-6">
        <button
          onClick={() => setActiveTab("requests")}
          className={`px-5 py-3 font-semibold text-sm transition-all duration-200 border-b-2 ${
            activeTab === "requests" ? "border-cyan-500 text-cyan-400" : "border-transparent text-slate-400 hover:text-slate-200"
          }`}
        >
          Document Requests
        </button>
        <button
          onClick={() => setActiveTab("templates")}
          className={`px-5 py-3 font-semibold text-sm transition-all duration-200 border-b-2 ${
            activeTab === "templates" ? "border-cyan-500 text-cyan-400" : "border-transparent text-slate-400 hover:text-slate-200"
          }`}
        >
          Letter Templates Config
        </button>
      </div>

      {loading ? (
        <div className="text-center py-12">
          <div className="w-8 h-8 border-4 border-slate-700 border-t-cyan-500 rounded-full animate-spin mx-auto mb-3" />
          <p className="text-slate-400">Loading resources...</p>
        </div>
      ) : activeTab === "requests" ? (
        <Card>
          <CardHeader>
            <CardTitle>Requests Registry</CardTitle>
          </CardHeader>
          <CardContent>
            {requests.length === 0 ? (
              <div className="text-center py-12 text-slate-500">No requests submitted by students yet.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-800 text-slate-300 text-sm font-semibold">
                      <th className="px-4 py-3">Student Name</th>
                      <th className="px-4 py-3">Roll Number</th>
                      <th className="px-4 py-3">Type</th>
                      <th className="px-4 py-3">Reason</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {requests.map((req) => (
                      <tr key={req._id} className="border-b border-slate-800 hover:bg-slate-800/10 text-slate-300 text-sm">
                        <td className="px-4 py-3 font-medium text-slate-200">
                          {req.student?.user ? `${req.student.user.firstName} ${req.student.user.lastName}` : "Unknown"}
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-slate-400">{req.student?.rollNumber || "—"}</td>
                        <td className="px-4 py-3 font-semibold">{req.type}</td>
                        <td className="px-4 py-3 max-w-xs truncate">{req.reason}</td>
                        <td className="px-4 py-3">
                          <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                            req.status === "APPROVED"
                              ? "bg-green-600/20 text-green-400 border border-green-500/20"
                              : req.status === "REJECTED"
                              ? "bg-red-600/20 text-red-400 border border-red-500/20"
                              : "bg-yellow-600/20 text-yellow-400 border border-yellow-500/20"
                          }`}>
                            {req.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right space-x-2">
                          {req.status === "PENDING" ? (
                            <>
                              <Button size="sm" variant="primary" className="gap-1" onClick={() => handleApprove(req._id)}>
                                <CheckCircle className="w-4 h-4" /> Approve
                              </Button>
                              <Button size="sm" variant="danger" className="gap-1" onClick={() => setRejectId(req._id)}>
                                <XCircle className="w-4 h-4" /> Reject
                              </Button>
                            </>
                          ) : (
                            <span className="text-xs text-slate-500">Processed</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {templates.map((tpl) => (
            <Card key={tpl._id} className="border border-slate-800 bg-slate-900/40">
              <CardHeader className="flex flex-row justify-between items-start">
                <div>
                  <CardTitle>{tpl.title}</CardTitle>
                  <span className="text-xs font-mono text-cyan-400 bg-cyan-950/20 px-2.5 py-0.5 rounded border border-cyan-500/25 mt-1.5 inline-block">{tpl.type}</span>
                </div>
                <Button variant="secondary" size="sm" className="gap-1" onClick={() => handleEditTemplateClick(tpl)}>
                  <Edit className="w-3.5 h-3.5" /> Edit Template
                </Button>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="bg-slate-950 p-4 rounded-lg border border-slate-800 text-sm text-slate-300 whitespace-pre-wrap leading-relaxed">
                  {tpl.bodyTemplate}
                </div>
                <div className="text-xs text-slate-400">
                  <strong>Signature:</strong> {tpl.signatureName || "Registrar Office"}
                </div>
                <div className="text-xs text-slate-500 pt-2 border-t border-slate-800">
                  Placeholders allowed: <code>{"{{studentName}}"}</code>, <code>{"{{guardianName}}"}</code>, <code>{"{{rollNumber}}"}</code>, <code>{"{{program}}"}</code>, <code>{"{{section}}"}</code>, <code>{"{{semester}}"}</code>, <code>{"{{reason}}"}</code>, <code>{"{{date}}"}</code>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Reject Modal */}
      {rejectId && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 border border-slate-800 rounded-xl max-w-md w-full p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-slate-100 mb-4">Reject Request</h3>
            <form onSubmit={handleRejectSubmit} className="space-y-4">
              <Input
                label="Reason for Rejection *"
                placeholder="Specify reason..."
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                required
              />
              <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
                <Button type="button" variant="secondary" onClick={() => setRejectId(null)}>
                  Cancel
                </Button>
                <Button type="submit" variant="danger">
                  Reject Request
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Template Modal */}
      {editTemplate && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 border border-slate-800 rounded-xl max-w-lg w-full p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-slate-100 mb-4">Edit Letter Template ({editTemplate.type})</h3>
            <form onSubmit={handleSaveTemplateSubmit} className="space-y-4">
              <Input
                label="Header / Title *"
                value={tempTitle}
                onChange={(e) => setTempTitle(e.target.value)}
                required
              />
              <div className="flex flex-col">
                <label className="text-slate-400 text-sm font-medium mb-1">Body Template *</label>
                <textarea
                  className="w-full px-4 py-2.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 h-36 resize-none text-sm leading-relaxed"
                  value={tempBody}
                  onChange={(e) => setTempBody(e.target.value)}
                  required
                />
              </div>
              <Input
                label="Signature Label"
                placeholder="e.g. Dean Office"
                value={tempSig}
                onChange={(e) => setTempSig(e.target.value)}
              />
              <div className="text-xs text-slate-500 bg-slate-950 p-2.5 rounded border border-slate-800 leading-normal">
                Format placeholders strictly using double braces. Example: <code>{"{{studentName}}"}</code>, <code>{"{{rollNumber}}"}</code>.
              </div>
              <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
                <Button type="button" variant="secondary" onClick={() => setEditTemplate(null)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary">
                  Save Changes
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default DocumentApprovals;

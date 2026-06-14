import React, { useState, useEffect } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "../../components/Card";
import Button from "../../components/Button";
import Alert from "../../components/Alert";
import { Textarea, Input } from "../../components/Form";
import { odLeave } from "../../api/endpoints";
import { Calendar, FileText, ArrowRight, Eye, X, MessageSquare, ShieldAlert, Check, Ban, Search } from "lucide-react";

const ODManagement = () => {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // Search & Filter
  const [searchTerm, setSearchTerm] = useState("");
  const [activeTab, setActiveTab] = useState("ALL");
  const [selectedRequest, setSelectedRequest] = useState(null);

  // Override Modal
  const [overrideModalOpen, setOverrideModalOpen] = useState(false);
  const [overrideType, setOverrideType] = useState(""); // "APPROVED" or "REJECTED"
  const [comment, setComment] = useState("");
  const [overrideLoading, setOverrideLoading] = useState(false);
  const [overrideError, setOverrideError] = useState(null);

  useEffect(() => {
    loadRequests();
  }, [activeTab]);

  const loadRequests = async () => {
    setLoading(true);
    setError(null);
    try {
      const query = { limit: 150 };
      if (activeTab !== "ALL") {
        query.status = activeTab;
      }
      const res = await odLeave.listRequests(query);
      setRequests(res.data?.data || []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load OD requests.");
    } finally {
      setLoading(false);
    }
  };

  // Client-side search logic
  const filteredRequests = requests.filter((req) => {
    const studentName = `${req.student?.user?.firstName || ""} ${req.student?.user?.lastName || ""}`.toLowerCase();
    const rollNumber = (req.student?.rollNumber || "").toLowerCase();
    const courseName = (req.course?.name || "").toLowerCase();
    const courseCode = (req.course?.code || "").toLowerCase();
    const term = searchTerm.toLowerCase();

    return (
      studentName.includes(term) ||
      rollNumber.includes(term) ||
      courseName.includes(term) ||
      courseCode.includes(term)
    );
  });

  const getStatusColor = (status) => {
    switch (status) {
      case "APPROVED":
        return "bg-green-500/10 text-green-400 border border-green-500/20";
      case "REJECTED":
        return "bg-red-500/10 text-red-400 border border-red-500/20";
      default:
        return "bg-yellow-500/10 text-yellow-400 border border-yellow-500/20";
    }
  };

  const handleOpenDoc = (base64Str) => {
    if (!base64Str) return;
    const newWindow = window.open();
    newWindow.document.write(
      `<iframe src="${base64Str}" frameborder="0" style="border:0; top:0px; left:0px; bottom:0px; right:0px; width:100%; height:100%;" allowfullscreen></iframe>`
    );
  };

  const openOverrideModal = (type) => {
    setOverrideType(type);
    setComment("");
    setOverrideError(null);
    setOverrideModalOpen(true);
  };

  const handleConfirmOverride = async () => {
    setOverrideLoading(true);
    setOverrideError(null);
    try {
      await odLeave.overrideRequest(selectedRequest._id, {
        status: overrideType,
        comment: comment,
      });

      setOverrideModalOpen(false);
      setSelectedRequest(null);
      loadRequests();
    } catch (err) {
      setOverrideError(err.response?.data?.message || "Failed to override decision.");
    } finally {
      setOverrideLoading(false);
    }
  };

  return (
    <div className="relative">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-100 flex items-center gap-2">
          <ShieldAlert className="w-8 h-8 text-cyan-400" /> Academic Event &amp; Leave Requests
        </h1>
        <p className="text-slate-400 mt-1">Administrative panel to monitor and override Student Event Duty &amp; Leave decisions</p>
      </div>

      {/* Filters & Search Controls */}
      <div className="flex flex-col md:flex-row gap-4 justify-between items-stretch md:items-center mb-6">
        {/* Tabs */}
        <div className="flex border-b border-slate-800 gap-2 overflow-x-auto">
          {["ALL", "PENDING", "APPROVED", "REJECTED"].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-2 text-sm font-medium border-b-2 whitespace-nowrap transition-all duration-200 ${
                activeTab === tab
                  ? "border-cyan-500 text-cyan-400"
                  : "border-transparent text-slate-400 hover:text-slate-200"
              }`}
            >
              {tab.charAt(0) + tab.slice(1).toLowerCase()}
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="relative w-full md:w-80">
          <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
            <Search className="w-5 h-5" />
          </span>
          <input
            type="text"
            placeholder="Search by student, roll, or course..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-lg bg-slate-900 border border-slate-700 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 text-sm"
          />
        </div>
      </div>

      {error && <Alert type="error" className="mb-6" title="Error">{error}</Alert>}

      {loading ? (
        <Card className="border border-slate-800 bg-slate-900/40">
          <CardContent className="py-16 text-center">
            <div className="w-10 h-10 border-4 border-slate-800 border-t-cyan-500 rounded-full animate-spin mx-auto mb-4" />
            <p className="text-slate-400">Loading requests...</p>
          </CardContent>
        </Card>
      ) : filteredRequests.length === 0 ? (
        <Card className="border border-slate-800 bg-slate-900/40">
          <CardContent className="py-16 text-center">
            <Calendar className="w-12 h-12 text-slate-600 mx-auto mb-4" />
            <p className="text-slate-300 font-medium text-lg">No requests found</p>
            <p className="text-slate-500 text-sm mt-1 max-w-md mx-auto">
              We couldn't find any requests matching your criteria. Try refining your filters or search term.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-950/40">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-900/80 text-slate-300 border-b border-slate-800 text-xs font-semibold uppercase tracking-wider">
                <th className="px-6 py-4">Student</th>
                <th className="px-6 py-4">Course</th>
                <th className="px-6 py-4">Duration</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800 text-slate-300 text-sm">
              {filteredRequests.map((req) => (
                <tr key={req._id} className="hover:bg-slate-900/40 transition-colors">
                  <td className="px-6 py-4">
                    <div className="font-semibold text-slate-100">
                      {req.student?.user?.firstName} {req.student?.user?.lastName || ""}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      Roll: {req.student?.rollNumber || "N/A"}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    {req.academicEvent ? (
                      <>
                        <div className="font-semibold text-slate-100">{req.academicEvent.title}</div>
                        <div className="text-xs text-slate-500 mt-0.5">Event ({req.academicEvent.type})</div>
                      </>
                    ) : (
                      <>
                        <div className="font-semibold text-slate-100">{req.course?.name || "General"}</div>
                        <div className="text-xs text-slate-500 mt-0.5">{req.course?.code || "Academic Leave"}</div>
                      </>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-1.5 text-slate-200">
                      <span>{new Date(req.startDate).toLocaleDateString()}</span>
                      <ArrowRight className="w-3.5 h-3.5 text-slate-500" />
                      <span>{new Date(req.endDate).toLocaleDateString()}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`px-2.5 py-1 text-xs font-semibold rounded-full uppercase ${getStatusColor(req.status)}`}>
                      {req.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button
                      onClick={() => setSelectedRequest(req)}
                      className="text-cyan-400 hover:text-cyan-300 hover:bg-slate-800/40 p-2 rounded-lg transition-all"
                      title="Manage Request"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Details & Override Side Panel */}
      {selectedRequest && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex justify-end z-50 animate-fade-in">
          <div className="absolute inset-0" onClick={() => setSelectedRequest(null)} />
          <div className="relative w-full max-w-lg bg-slate-900 h-full border-l border-slate-800 shadow-2xl p-6 overflow-y-auto flex flex-col justify-between z-10 transition-transform">
            <div>
              <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-6">
                <h3 className="text-xl font-bold text-slate-100 flex items-center gap-2">
                  <ShieldAlert className="w-5 h-5 text-amber-500" /> Administrative Override
                </h3>
                <button
                  onClick={() => setSelectedRequest(null)}
                  className="text-slate-400 hover:text-slate-200 p-1 bg-slate-800/50 hover:bg-slate-800 rounded-lg transition-all"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-6">
                <div className="bg-slate-950/40 border border-slate-800 p-4 rounded-lg">
                  <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Student Profile Details</h4>
                  <div className="space-y-1.5 text-xs text-slate-300">
                    <div><strong>Name:</strong> {selectedRequest.studentName || `${selectedRequest.student?.user?.firstName || ""} ${selectedRequest.student?.user?.lastName || ""}`}</div>
                    <div><strong>Roll No:</strong> {selectedRequest.rollNumber || selectedRequest.student?.rollNumber || "N/A"}</div>
                    <div><strong>Department:</strong> {selectedRequest.departmentName || selectedRequest.student?.department?.name || "N/A"}</div>
                    <div><strong>Semester:</strong> Semester {selectedRequest.semester || selectedRequest.student?.currentSemester || "N/A"}</div>
                    <div><strong>Section:</strong> Section {selectedRequest.section || selectedRequest.student?.section || "N/A"}</div>
                  </div>
                </div>

                <div>
                  <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Event / Course</h4>
                  <p className="text-slate-200 font-medium">
                    {selectedRequest.academicEvent ? (
                      `[Event] ${selectedRequest.academicEvent.title} (${selectedRequest.academicEvent.type})`
                    ) : (
                      selectedRequest.course ? `${selectedRequest.course.name} (${selectedRequest.course.code})` : "General Academic Leave"
                    )}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Start Date</h4>
                    <p className="text-slate-200 font-medium">{new Date(selectedRequest.startDate).toLocaleDateString()}</p>
                  </div>
                  <div>
                    <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">End Date</h4>
                    <p className="text-slate-200 font-medium">{new Date(selectedRequest.endDate).toLocaleDateString()}</p>
                  </div>
                </div>

                <div>
                  <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Reason</h4>
                  <p className="text-slate-300 bg-slate-950/40 p-3 rounded-lg border border-slate-800/60 leading-relaxed text-sm">
                    {selectedRequest.reason}
                  </p>
                </div>

                <div>
                  <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Supporting Document</h4>
                  {selectedRequest.supportingDocument ? (
                    <button
                      onClick={() => handleOpenDoc(selectedRequest.supportingDocument)}
                      className="flex items-center gap-3 w-full p-3 rounded-lg bg-cyan-600/10 hover:bg-cyan-600/20 text-cyan-400 border border-cyan-500/20 transition-all font-medium text-sm"
                    >
                      <FileText className="w-5 h-5" />
                      <span>View Supporting Document</span>
                    </button>
                  ) : (
                    <p className="text-sm text-slate-500 italic">No document uploaded</p>
                  )}
                </div>

                {/* History/Comments Timeline */}
                <div>
                  <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">Audit Logs & Timeline</h4>
                  <div className="space-y-4">
                    {selectedRequest.comments?.length === 0 ? (
                      <p className="text-sm text-slate-500 italic">No status activity logged yet.</p>
                    ) : (
                      selectedRequest.comments.map((c, i) => (
                        <div key={i} className="flex gap-3 text-sm">
                          <div className="flex-shrink-0 w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center text-slate-300">
                            <MessageSquare className="w-4 h-4" />
                          </div>
                          <div className="flex-1 bg-slate-950/40 border border-slate-800/80 p-3 rounded-lg">
                            <div className="flex justify-between items-center mb-1">
                              <span className="font-semibold text-slate-300">
                                {c.user?.firstName ? `${c.user.firstName} ${c.user.lastName || ""}` : "User"}
                              </span>
                              <span className="text-xs text-slate-500">
                                {new Date(c.createdAt).toLocaleString()}
                              </span>
                            </div>
                            <p className="text-slate-400 text-xs leading-relaxed">{c.comment}</p>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="border-t border-slate-800 pt-4 mt-6 space-y-3">
              <div className="flex gap-4">
                <Button
                  onClick={() => openOverrideModal("REJECTED")}
                  variant="danger"
                  className="flex-1"
                >
                  <Ban className="w-4 h-4" /> Override Reject
                </Button>
                <Button
                  onClick={() => openOverrideModal("APPROVED")}
                  className="flex-1 bg-green-600 hover:bg-green-700 text-white shadow-green-600/10"
                >
                  <Check className="w-4 h-4" /> Override Approve
                </Button>
              </div>
              <Button onClick={() => setSelectedRequest(null)} variant="secondary" className="w-full">
                Close Panel
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Admin Override Confirmation Modal */}
      {overrideModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 animate-fade-in">
          <div className="bg-slate-900 border border-slate-800 w-full max-w-md rounded-xl shadow-2xl p-6 relative">
            <h3 className="text-lg font-bold text-slate-100 mb-4 flex items-center gap-2">
              {overrideType === "APPROVED" ? (
                <span className="text-green-400">Override: Set Approved</span>
              ) : (
                <span className="text-red-400">Override: Set Rejected</span>
              )}
            </h3>

            {overrideError && <Alert type="error" className="mb-4">{overrideError}</Alert>}

            <p className="text-slate-300 text-sm mb-4">
              <strong>WARNING:</strong> This action will override any coordinator decision and retroactively update matching attendance records. Please specify the reason for this administrative override.
            </p>

            <Textarea
              label="Override Notes (Logged to Audit Timeline)"
              placeholder="e.g., Overriding coordinator rejection on medical grounds proof verification."
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              rows={3}
              required
            />

            <div className="flex gap-4 justify-end mt-6">
              <Button
                variant="secondary"
                onClick={() => setOverrideModalOpen(false)}
                disabled={overrideLoading}
              >
                Cancel
              </Button>
              <Button
                onClick={handleConfirmOverride}
                isLoading={overrideLoading}
                disabled={!comment || comment.trim().length < 5}
                className={
                  overrideType === "APPROVED"
                    ? "bg-green-600 hover:bg-green-700 text-white"
                    : "bg-red-600 hover:bg-red-700 text-white"
                }
              >
                Confirm Override
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ODManagement;

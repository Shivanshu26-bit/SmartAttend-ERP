import React, { useState, useEffect } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "../../components/Card";
import Button from "../../components/Button";
import Alert from "../../components/Alert";
import { Textarea } from "../../components/Form";
import { odLeave } from "../../api/endpoints";
import { Calendar, FileText, ArrowRight, Eye, X, MessageSquare, Check, Ban } from "lucide-react";

const ODApprovals = () => {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState("PENDING");
  const [selectedRequest, setSelectedRequest] = useState(null);

  // Modal / Action states
  const [actionModalOpen, setActionModalOpen] = useState(false);
  const [actionType, setActionType] = useState(""); // "APPROVED" or "REJECTED"
  const [comment, setComment] = useState("");
  const [actionLoading, setActionLoading] = useState(false);
  const [actionError, setActionError] = useState(null);

  useEffect(() => {
    loadRequests();
  }, [activeTab]);

  const loadRequests = async () => {
    setLoading(true);
    setError(null);
    try {
      const query = { limit: 100 };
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

  const openActionModal = (type) => {
    setActionType(type);
    setComment("");
    setActionError(null);
    setActionModalOpen(true);
  };

  const handleConfirmAction = async () => {
    if (actionType === "REJECTED" && (!comment || comment.trim().length < 5)) {
      setActionError("A reason (minimum 5 characters) is mandatory for rejection.");
      return;
    }
    setActionLoading(true);
    setActionError(null);
    try {
      await odLeave.actionRequest(selectedRequest._id, {
        status: actionType,
        comment: comment,
      });
      
      // Close everything and refresh
      setActionModalOpen(false);
      setSelectedRequest(null);
      loadRequests();
    } catch (err) {
      setActionError(err.response?.data?.message || "Failed to submit decision.");
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="relative">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-100">OD Approvals</h1>
        <p className="text-slate-400 mt-1">Review and action On-Duty Leave requests submitted by students</p>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-800 mb-6 gap-2">
        {["PENDING", "APPROVED", "REJECTED", "ALL"].map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-all duration-200 ${
              activeTab === tab
                ? "border-cyan-500 text-cyan-400"
                : "border-transparent text-slate-400 hover:text-slate-200"
            }`}
          >
            {tab.charAt(0) + tab.slice(1).toLowerCase()}
          </button>
        ))}
      </div>

      {error && <Alert type="error" className="mb-6" title="Error">{error}</Alert>}

      {loading ? (
        <Card className="border border-slate-800 bg-slate-900/40">
          <CardContent className="py-16 text-center">
            <div className="w-10 h-10 border-4 border-slate-800 border-t-cyan-500 rounded-full animate-spin mx-auto mb-4" />
            <p className="text-slate-400">Loading requests...</p>
          </CardContent>
        </Card>
      ) : requests.length === 0 ? (
        <Card className="border border-slate-800 bg-slate-900/40">
          <CardContent className="py-16 text-center">
            <Calendar className="w-12 h-12 text-slate-600 mx-auto mb-4" />
            <p className="text-slate-300 font-medium text-lg">No requests found</p>
            <p className="text-slate-500 text-sm mt-1 max-w-md mx-auto">
              There are no requests matching the status "{activeTab.toLowerCase()}".
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Requests List */}
          <div className={`${selectedRequest ? "lg:col-span-7" : "lg:col-span-12"} transition-all duration-300`}>
            <div className="overflow-x-auto rounded-2xl border border-slate-800/80 bg-slate-950/40 shadow-inner">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-900/40 text-slate-400 border-b border-slate-800 text-[10px] font-extrabold uppercase tracking-wider">
                    <th className="px-5 py-4">Student</th>
                    <th className="px-5 py-4">Course / Event</th>
                    <th className="px-5 py-4">Duration</th>
                    <th className="px-5 py-4">Status</th>
                    <th className="px-5 py-4 text-right">Review</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-850 text-slate-300 text-sm">
                  {requests.map((req) => (
                    <tr 
                      key={req._id} 
                      className={`transition-colors duration-150 cursor-pointer ${selectedRequest?._id === req._id ? "bg-slate-900/60" : "hover:bg-slate-900/30"}`}
                      onClick={() => setSelectedRequest(req)}
                    >
                      <td className="px-5 py-4">
                        <div className="font-bold text-slate-100">
                          {req.student?.user?.firstName} {req.student?.user?.lastName || ""}
                        </div>
                        <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                          Roll: {req.student?.rollNumber || "N/A"}
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        {req.academicEvent ? (
                          <>
                            <div className="font-bold text-slate-100 text-xs">{req.academicEvent.title}</div>
                            <div className="text-[10px] text-slate-500 font-medium uppercase mt-0.5">Event ({req.academicEvent.type})</div>
                          </>
                        ) : (
                          <>
                            <div className="font-bold text-slate-100 text-xs">{req.course?.name || "General"}</div>
                            <div className="text-[10px] text-slate-500 font-mono mt-0.5">{req.course?.code || "Academic Leave"}</div>
                          </>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-1 text-xs text-slate-200">
                          <span>{new Date(req.startDate).toLocaleDateString(undefined, {month: 'short', day: 'numeric'})}</span>
                          <ArrowRight className="w-3 h-3 text-slate-500" />
                          <span>{new Date(req.endDate).toLocaleDateString(undefined, {month: 'short', day: 'numeric'})}</span>
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black tracking-wider uppercase border ${getStatusColor(req.status)}`}>
                          {req.status}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-right" onClick={(e) => e.stopPropagation()}>
                        <button
                          onClick={() => setSelectedRequest(req)}
                          className={`p-2 rounded-xl transition-all duration-200 ${selectedRequest?._id === req._id ? "bg-cyan-500 text-slate-950" : "text-cyan-400 hover:text-cyan-300 hover:bg-slate-800/40"}`}
                          title="Review Request"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Details Panel */}
          {selectedRequest && (
            <div className="lg:col-span-5 border border-slate-800/80 bg-gradient-to-b from-slate-900/60 to-slate-900/10 backdrop-blur-md rounded-2xl p-5 shadow-2xl relative animate-fade-in space-y-5">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div>
                  <h3 className="text-base font-black text-slate-100">Request Details</h3>
                  <p className="text-[10px] text-slate-400 uppercase tracking-widest mt-0.5">Approval Portal</p>
                </div>
                <button
                  onClick={() => setSelectedRequest(null)}
                  className="text-slate-400 hover:text-slate-200 p-1.5 bg-slate-800/50 hover:bg-slate-800 rounded-xl transition-all"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-4">
                <div className="bg-slate-950/40 border border-slate-850 p-4 rounded-xl shadow-inner">
                  <h4 className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-2.5">Student Profile</h4>
                  <div className="grid grid-cols-2 gap-y-2 gap-x-4 text-xs text-slate-350">
                    <div>
                      <span className="block text-[10px] text-slate-500 uppercase font-semibold">Name</span>
                      <strong className="text-slate-200 font-bold">{selectedRequest.studentName || `${selectedRequest.student?.user?.firstName || ""} ${selectedRequest.student?.user?.lastName || ""}`}</strong>
                    </div>
                    <div>
                      <span className="block text-[10px] text-slate-500 uppercase font-semibold">Roll Number</span>
                      <strong className="text-slate-200 font-mono">{selectedRequest.rollNumber || selectedRequest.student?.rollNumber || "N/A"}</strong>
                    </div>
                    <div>
                      <span className="block text-[10px] text-slate-500 uppercase font-semibold">Department</span>
                      <span className="text-slate-300 font-semibold">{selectedRequest.departmentName || selectedRequest.student?.department?.name || "N/A"}</span>
                    </div>
                    <div>
                      <span className="block text-[10px] text-slate-500 uppercase font-semibold">Semester / Sec</span>
                      <span className="text-slate-300 font-semibold">Semester {selectedRequest.semester || selectedRequest.student?.currentSemester || "N/A"} ({selectedRequest.section || selectedRequest.student?.section || "A"})</span>
                    </div>
                  </div>
                </div>

                <div>
                  <h4 className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1">Target Context</h4>
                  <p className="text-sm text-slate-200 font-extrabold">
                    {selectedRequest.academicEvent ? (
                      `[Event] ${selectedRequest.academicEvent.title} (${selectedRequest.academicEvent.type})`
                    ) : (
                      selectedRequest.course ? `${selectedRequest.course.name} (${selectedRequest.course.code})` : "General Academic Leave"
                    )}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <h4 className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1">Start Date</h4>
                    <p className="text-xs text-slate-200 font-bold flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-cyan-500" />
                      {new Date(selectedRequest.startDate).toLocaleDateString(undefined, {dateStyle: 'medium'})}
                    </p>
                  </div>
                  <div>
                    <h4 className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1">End Date</h4>
                    <p className="text-xs text-slate-200 font-bold flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-cyan-500" />
                      {new Date(selectedRequest.endDate).toLocaleDateString(undefined, {dateStyle: 'medium'})}
                    </p>
                  </div>
                </div>

                <div>
                  <h4 className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1.5">Student Reason</h4>
                  <p className="text-xs text-slate-300 bg-slate-950/40 p-3.5 rounded-xl border border-slate-850 leading-relaxed font-medium shadow-inner">
                    {selectedRequest.reason}
                  </p>
                </div>

                <div>
                  <h4 className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-2">Academic Proof Attachment</h4>
                  {selectedRequest.supportingDocument ? (
                    <button
                      onClick={() => handleOpenDoc(selectedRequest.supportingDocument)}
                      className="flex items-center justify-center gap-2 w-full py-2.5 rounded-xl bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-400 border border-cyan-500/25 transition-all font-bold text-xs uppercase tracking-wider shadow-sm"
                    >
                      <FileText className="w-4 h-4" />
                      <span>View Supporting Document</span>
                    </button>
                  ) : (
                    <p className="text-xs text-slate-500 italic bg-slate-950/20 p-3 rounded-xl text-center border border-slate-850">No files uploaded by student</p>
                  )}
                </div>

                {/* Comments activity */}
                <div>
                  <h4 className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-2.5">Decision Log</h4>
                  <div className="space-y-3">
                    {selectedRequest.comments?.length === 0 ? (
                      <p className="text-xs text-slate-550 italic bg-slate-950/20 p-3 rounded-xl text-center border border-slate-850">No logs on this request yet</p>
                    ) : (
                      selectedRequest.comments.map((c, i) => (
                        <div key={i} className="flex gap-2.5 text-xs">
                          <div className="flex-shrink-0 w-7 h-7 rounded-full bg-slate-800 border border-slate-700/50 flex items-center justify-center text-slate-300 font-bold">
                            C
                          </div>
                          <div className="flex-1 bg-slate-950/40 border border-slate-850 p-2.5 rounded-xl">
                            <div className="flex justify-between items-center mb-1">
                              <span className="font-bold text-slate-300 text-[10px]">
                                {c.user?.firstName ? `${c.user.firstName} ${c.user.lastName || ""}` : "Advisor"}
                              </span>
                              <span className="text-[9px] text-slate-550">
                                {new Date(c.createdAt).toLocaleDateString(undefined, {month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'})}
                              </span>
                            </div>
                            <p className="text-slate-400 text-[11px] leading-normal font-medium">{c.comment}</p>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>

              <div className="border-t border-slate-850 pt-4">
                {selectedRequest.status === "PENDING" ? (
                  <div className="flex gap-3">
                    <Button
                      onClick={() => openActionModal("REJECTED")}
                      variant="danger"
                      className="flex-1 py-2.5 font-bold text-xs uppercase tracking-wider rounded-xl transition-all shadow-md shadow-red-500/10"
                    >
                      <Ban className="w-3.5 h-3.5" /> Reject
                    </Button>
                    <Button
                      onClick={() => openActionModal("APPROVED")}
                      variant="primary"
                      className="flex-1 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-slate-950 font-extrabold text-xs uppercase tracking-wider rounded-xl transition-all shadow-lg shadow-emerald-500/10"
                    >
                      <Check className="w-3.5 h-3.5" /> Approve
                    </Button>
                  </div>
                ) : (
                  <Button onClick={() => setSelectedRequest(null)} variant="secondary" className="w-full py-2.5 rounded-xl font-bold text-xs uppercase tracking-widest bg-slate-800 border border-slate-700/50 hover:bg-slate-700/80 text-slate-300 transition-all">
                    Close Details
                  </Button>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Approve/Reject Confirmation Modal */}
      {actionModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 animate-fade-in">
          <div className="bg-slate-900 border border-slate-800 w-full max-w-md rounded-xl shadow-2xl p-6 relative">
            <h3 className="text-lg font-bold text-slate-100 mb-4 flex items-center gap-2">
              {actionType === "APPROVED" ? (
                <span className="text-green-400">Approve Request</span>
              ) : (
                <span className="text-red-400">Reject Request</span>
              )}
            </h3>

            {actionError && <Alert type="error" className="mb-4">{actionError}</Alert>}

            <p className="text-slate-300 text-sm mb-4">
              Please enter any notes or comments detailing this decision. This comment will be logged in the history timeline visible to the student.
            </p>

            <Textarea
              label="Coordinator Notes"
              placeholder="e.g., Valid sports event document verified."
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              rows={3}
            />

            <div className="flex gap-4 justify-end mt-6">
              <Button
                variant="secondary"
                onClick={() => setActionModalOpen(false)}
                disabled={actionLoading}
              >
                Cancel
              </Button>
              <Button
                onClick={handleConfirmAction}
                isLoading={actionLoading}
                className={
                  actionType === "APPROVED"
                    ? "bg-green-600 hover:bg-green-700 text-white"
                    : "bg-red-600 hover:bg-red-700 text-white"
                }
              >
                Confirm {actionType === "APPROVED" ? "Approval" : "Rejection"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ODApprovals;

import React, { useEffect, useState } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "../../components/Card";
import Button from "../../components/Button";
import { Input } from "../../components/Form";
import Alert from "../../components/Alert";
import { documents } from "../../api/endpoints";
import { FileText, Plus, Download, Printer, RefreshCw, Clock } from "lucide-react";

const DocumentRequests = () => {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  // New request form states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [reqType, setReqType] = useState("BONAFIDE");
  const [reqReason, setReqReason] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Document Viewer Print State
  const [printDoc, setPrintDoc] = useState(null);

  useEffect(() => {
    loadRequests();
  }, []);

  const loadRequests = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await documents.getRequests();
      setRequests(res.data.data || []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load document requests");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!reqReason.trim()) {
      setError("Please specify a reason for the request");
      return;
    }

    setSubmitting(true);
    setError(null);
    setSuccess(null);
    try {
      await documents.createRequest({
        type: reqType,
        reason: reqReason.trim(),
      });
      setSuccess("Document request submitted successfully!");
      setReqReason("");
      setIsModalOpen(false);
      loadRequests();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to submit request");
    } finally {
      setSubmitting(false);
    }
  };

  const handlePrint = (doc) => {
    setPrintDoc(doc);
    setTimeout(() => {
      window.print();
    }, 500);
  };

  if (printDoc) {
    return (
      <div className="bg-white text-slate-900 p-8 min-h-screen flex flex-col justify-between print:p-0 print:m-0" id="print-area">
        <div className="text-center border-b-2 border-slate-900 pb-4 mb-8">
          <h1 className="text-2xl font-bold uppercase tracking-wide">SmartAttend University</h1>
          <p className="text-sm font-medium text-slate-600">Office of the Registrar / Academic Affairs</p>
          <p className="text-xs text-slate-500 mt-1">Campus Road, University City, India</p>
        </div>

        <div className="flex justify-between text-sm mb-12">
          <div>
            <strong>Ref No:</strong> SA-{printDoc._id.slice(-6).toUpperCase()}
          </div>
          <div>
            <strong>Date:</strong> {new Date(printDoc.approvedAt || printDoc.updatedAt).toLocaleDateString()}
          </div>
        </div>

        <div className="flex-1 my-8 text-center max-w-2xl mx-auto">
          <h2 className="text-xl font-bold underline mb-8 uppercase tracking-wider">{printDoc.type} CERTIFICATE</h2>
          <p className="text-lg leading-relaxed text-justify indent-8">
            {printDoc.generatedContent || "Document content template is loading..."}
          </p>
        </div>

        <div className="flex justify-between items-end mt-24">
          <div className="text-xs text-slate-400">
            * This is an digitally approved document and does not require a physical signature.
          </div>
          <div className="text-center border-t border-slate-900 pt-2 px-8 min-w-[180px]">
            <p className="font-bold text-sm">Authorized Signatory</p>
            <p className="text-xs text-slate-500">Registrar Office</p>
          </div>
        </div>

        <div className="mt-8 flex gap-4 no-print">
          <Button variant="primary" onClick={() => window.print()} className="gap-2">
            <Printer className="w-4 h-4" /> Print PDF
          </Button>
          <Button variant="secondary" onClick={() => setPrintDoc(null)}>
            Back to Dashboard
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-100 flex items-center gap-2">
            <FileText className="w-8 h-8 text-cyan-400" /> Document Vault
          </h1>
          <p className="text-slate-400 mt-2">Request official Bonafide and NOC certificates from administration</p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={loadRequests} disabled={loading}>
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          </Button>
          <Button variant="primary" onClick={() => setIsModalOpen(true)} className="gap-2">
            <Plus className="w-4 h-4" /> Request Certificate
          </Button>
        </div>
      </div>

      {success && <Alert type="success" className="mb-6">{success}</Alert>}
      {error && <Alert type="error" className="mb-6">{error}</Alert>}

      <Card>
        <CardHeader>
          <CardTitle>My Requests</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-12">
              <div className="w-8 h-8 border-4 border-slate-700 border-t-cyan-500 rounded-full animate-spin mx-auto mb-3" />
              <p className="text-slate-400">Loading document vault...</p>
            </div>
          ) : requests.length === 0 ? (
            <div className="text-center py-12 text-slate-500">
              <FileText className="w-12 h-12 mx-auto mb-4 opacity-25" />
              <p className="font-semibold text-slate-300">No requests submitted</p>
              <p className="text-sm text-slate-500 mt-1">Submit a request to generate offical college letters.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-300 text-sm font-semibold">
                    <th className="px-4 py-3">Type</th>
                    <th className="px-4 py-3">Submission Date</th>
                    <th className="px-4 py-3">Reason</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {requests.map((req) => (
                    <tr key={req._id} className="border-b border-slate-800 hover:bg-slate-800/20 text-slate-300 text-sm">
                      <td className="px-4 py-3 font-semibold text-slate-100">{req.type}</td>
                      <td className="px-4 py-3">{new Date(req.createdAt).toLocaleDateString()}</td>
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
                      <td className="px-4 py-3 text-right">
                        {req.status === "APPROVED" ? (
                          <Button size="sm" variant="secondary" className="gap-1.5" onClick={() => handlePrint(req)}>
                            <Download className="w-4 h-4" /> Download PDF
                          </Button>
                        ) : req.status === "REJECTED" ? (
                          <span className="text-xs text-slate-500" title={req.rejectionReason}>Hover for Reason</span>
                        ) : (
                          <span className="text-xs text-slate-500 flex items-center gap-1 justify-end"><Clock className="w-3.5 h-3.5" /> Processing</span>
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

      {/* New Request Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50 no-print">
          <div className="bg-slate-900 border border-slate-800 rounded-xl max-w-md w-full p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-slate-100 mb-4">Request Official Certificate</h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="flex flex-col">
                <label className="text-slate-400 text-sm font-medium mb-1">Certificate Type</label>
                <select
                  value={reqType}
                  onChange={(e) => setReqType(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500"
                >
                  <option value="BONAFIDE">Bonafide Certificate</option>
                  <option value="NOC">No Objection Certificate (NOC)</option>
                </select>
              </div>

              <Input
                label="Reason / Purpose *"
                placeholder="e.g. Passport Application, Education Loan, Internship"
                value={reqReason}
                onChange={(e) => setReqReason(e.target.value)}
                required
              />

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
                <Button type="button" variant="secondary" onClick={() => setIsModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" disabled={submitting}>
                  {submitting ? "Submitting..." : "Submit Request"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default DocumentRequests;

import React, { useState, useEffect } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "../../components/Card";
import { placement } from "../../api/endpoints";
import Alert from "../../components/Alert";
import Button from "../../components/Button";
import { Briefcase, Building, MapPin, DollarSign, FileText, CheckCircle2 } from "lucide-react";

const PlacementDrives = () => {
  const [drives, setDrives] = useState([]);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [resumeUrl, setResumeUrl] = useState("");
  const [applyDriveId, setApplyDriveId] = useState(null);

  useEffect(() => {
    loadDrivesAndApplications();
  }, []);

  const loadDrivesAndApplications = async () => {
    setLoading(true);
    try {
      const drivesRes = await placement.getDrives();
      const appsRes = await placement.getApplications();
      setDrives(drivesRes.data?.data || []);
      setApplications(appsRes.data?.data || []);
    } catch (err) {
      setError("Failed to load placement drives or applications.");
    } finally {
      setLoading(false);
    }
  };

  const handleApply = async (driveId) => {
    if (!resumeUrl.trim()) {
      alert("Please provide a valid resume URL/link.");
      return;
    }
    setError(null);
    try {
      await placement.applyDrive(driveId, { resumeUrl });
      alert("Application submitted successfully!");
      setApplyDriveId(null);
      setResumeUrl("");
      loadDrivesAndApplications();
    } catch (err) {
      setError(err.response?.data?.message || "Ineligibility: You do not meet the drive requirements.");
    }
  };

  const getApplicationStatus = (driveId) => {
    const app = applications.find(a => a.placementDrive?._id === driveId);
    return app ? app.status : null;
  };

  if (loading) return <div className="p-8 text-center text-slate-400">Loading placement portal...</div>;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-slate-100">Placement Portal</h1>
        <p className="text-slate-400 mt-1">Explore job openings, eligibility, and track your offers</p>
      </div>

      {error && <Alert type="error" title="Application Failed">{error}</Alert>}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Drives List */}
        <div className="lg:col-span-2 space-y-6">
          <h2 className="text-lg font-bold text-slate-200">Active Job Openings</h2>
          {drives.length === 0 ? (
            <p className="text-slate-500">No active placement drives currently published.</p>
          ) : (
            drives.map(drive => {
              const status = getApplicationStatus(drive._id);
              return (
                <Card key={drive._id} className="border border-slate-800 bg-slate-900/60 backdrop-blur-md">
                  <CardContent className="pt-6 space-y-4">
                    <div className="flex justify-between items-start">
                      <div>
                        <h3 className="text-xl font-bold text-slate-100">{drive.title}</h3>
                        <p className="text-cyan-400 font-medium mt-1 flex items-center gap-1.5">
                          <Building className="w-4 h-4" /> {drive.company?.name}
                        </p>
                      </div>
                      {status ? (
                        <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                          status === "SELECTED" ? "bg-green-500/20 text-green-400" :
                          status === "REJECTED" ? "bg-red-500/20 text-red-400" :
                          "bg-amber-500/20 text-amber-400"
                        }`}>
                          {status}
                        </span>
                      ) : (
                        <span className="px-3 py-1 rounded-full text-xs font-bold bg-slate-800 text-slate-400">
                          Not Applied
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm text-slate-300">
                      <div className="flex items-center gap-1.5">
                        <Briefcase className="w-4 h-4 text-slate-400" /> {drive.jobRole}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <DollarSign className="w-4 h-4 text-slate-400" /> {drive.package} LPA
                      </div>
                      <div className="flex items-center gap-1.5 col-span-2">
                        <MapPin className="w-4 h-4 text-slate-400" /> {drive.locations?.join(", ") || "Multiple"}
                      </div>
                    </div>

                    <div className="border-t border-slate-850 pt-4 flex flex-col md:flex-row justify-between gap-4 items-start md:items-center">
                      <div className="text-xs space-y-1">
                        <p className="text-slate-400">Branch Eligibility: <span className="text-slate-200">{drive.branches?.join(", ") || "All"}</span></p>
                        <p className="text-slate-400">Minimum CGPA Required: <span className="text-slate-200">{drive.cgpaCutoff || "None"}</span></p>
                      </div>

                      {!status && applyDriveId !== drive._id && (
                        <Button variant="primary" onClick={() => setApplyDriveId(drive._id)}>
                          Apply Now
                        </Button>
                      )}

                      {applyDriveId === drive._id && (
                        <div className="flex w-full md:w-auto items-center gap-2">
                          <input
                            type="text"
                            placeholder="Resume Link (Google Drive/GitHub)"
                            value={resumeUrl}
                            onChange={(e) => setResumeUrl(e.target.value)}
                            className="bg-slate-950 border border-slate-700 text-slate-100 text-sm rounded px-3 py-1.5 focus:outline-none focus:border-cyan-500 w-full md:w-64"
                          />
                          <Button variant="primary" onClick={() => handleApply(drive._id)}>Submit</Button>
                          <Button variant="secondary" onClick={() => setApplyDriveId(null)}>Cancel</Button>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })
          )}
        </div>

        {/* Applications widgets */}
        <div className="space-y-6">
          <h2 className="text-lg font-bold text-slate-200">Application History</h2>
          {applications.length === 0 ? (
            <p className="text-slate-500">No applications submitted yet.</p>
          ) : (
            applications.map(app => (
              <Card key={app._id} className="border border-slate-800 bg-slate-900/60 backdrop-blur-md">
                <CardContent className="pt-6 space-y-3">
                  <h4 className="font-bold text-slate-200">{app.placementDrive?.title}</h4>
                  <p className="text-xs text-slate-400">{app.placementDrive?.company?.name}</p>
                  <div className="flex justify-between items-center text-sm pt-2">
                    <span className="text-slate-400 font-semibold">{app.status}</span>
                    <span className="text-xs text-slate-500">Applied {new Date(app.createdAt).toLocaleDateString()}</span>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default PlacementDrives;

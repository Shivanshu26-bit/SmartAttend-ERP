import React, { useState, useEffect } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "../../components/Card";
import { placement } from "../../api/endpoints";
import Alert from "../../components/Alert";
import Button from "../../components/Button";
import { Input } from "../../components/Form";

const PlacementOfficerConsole = () => {
  const [companies, setCompanies] = useState([]);
  const [drives, setDrives] = useState([]);
  const [applications, setApplications] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Form states
  const [companyName, setCompanyName] = useState("");
  const [companyWebsite, setCompanyWebsite] = useState("");
  const [driveTitle, setDriveTitle] = useState("");
  const [driveRole, setDriveRole] = useState("");
  const [drivePkg, setDrivePkg] = useState("");
  const [driveCgpa, setDriveCgpa] = useState("");
  const [driveBranches, setDriveBranches] = useState("");
  const [selectedCompanyId, setSelectedCompanyId] = useState("");
  const [driveBatch, setDriveBatch] = useState("2026");

  useEffect(() => {
    loadConsoleData();
  }, []);

  const loadConsoleData = async () => {
    setLoading(true);
    try {
      const compRes = await placement.getCompanies();
      const drivesRes = await placement.getDrives();
      const appsRes = await placement.getApplications();
      const analyticsRes = await placement.getAnalytics();
      
      setCompanies(compRes.data?.data || []);
      setDrives(drivesRes.data?.data || []);
      setApplications(appsRes.data?.data || []);
      setAnalytics(analyticsRes.data?.data || null);

      if (compRes.data?.data?.length > 0) {
        setSelectedCompanyId(compRes.data.data[0]._id);
      }
    } catch (err) {
      setError("Failed to load console data.");
    } finally {
      setLoading(false);
    }
  };

  const handleCreateCompany = async (e) => {
    e.preventDefault();
    if (!companyName.trim()) return;
    try {
      await placement.createCompany({ name: companyName, website: companyWebsite });
      alert("Company created successfully.");
      setCompanyName("");
      setCompanyWebsite("");
      loadConsoleData();
    } catch (err) {
      setError("Failed to create company.");
    }
  };

  const handleCreateDrive = async (e) => {
    e.preventDefault();
    try {
      await placement.createDrive({
        company: selectedCompanyId,
        title: driveTitle,
        jobRole: driveRole,
        package: Number(drivePkg),
        cgpaCutoff: Number(driveCgpa || 0),
        branches: driveBranches.split(",").map(b => b.trim()).filter(Boolean),
        batch: driveBatch
      });
      alert("Drive scheduled successfully.");
      setDriveTitle("");
      setDriveRole("");
      setDrivePkg("");
      setDriveCgpa("");
      setDriveBranches("");
      loadConsoleData();
    } catch (err) {
      setError("Failed to schedule drive.");
    }
  };

  const handleUpdateStatus = async (appId, status) => {
    try {
      await placement.updateApplicationStatus(appId, { status, comments: "Updated by Placement Officer" });
      alert(`Candidate status updated to ${status}.`);
      loadConsoleData();
    } catch (err) {
      setError("Failed to update status.");
    }
  };

  if (loading) return <div className="p-8 text-center text-slate-400">Loading placement console...</div>;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-slate-100">Placement Officer Console</h1>
        <p className="text-slate-400 mt-1">Manage corporate drives, candidates lists, and placement stats</p>
      </div>

      {error && <Alert type="error" title="Error">{error}</Alert>}

      {/* Analytics overview */}
      {analytics && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <Card className="border border-slate-800 bg-slate-900/60 backdrop-blur-md">
            <CardContent className="pt-6">
              <p className="text-xs text-slate-400 font-medium">Placement Rate</p>
              <h3 className="text-2xl font-bold text-slate-100 mt-1">{analytics.placementRate}%</h3>
            </CardContent>
          </Card>
          <Card className="border border-slate-800 bg-slate-900/60 backdrop-blur-md">
            <CardContent className="pt-6">
              <p className="text-xs text-slate-400 font-medium">Highest Package</p>
              <h3 className="text-2xl font-bold text-slate-100 mt-1">{analytics.highestPackage} LPA</h3>
            </CardContent>
          </Card>
          <Card className="border border-slate-800 bg-slate-900/60 backdrop-blur-md">
            <CardContent className="pt-6">
              <p className="text-xs text-slate-400 font-medium">Average Package</p>
              <h3 className="text-2xl font-bold text-slate-100 mt-1">{analytics.averagePackage} LPA</h3>
            </CardContent>
          </Card>
          <Card className="border border-slate-800 bg-slate-900/60 backdrop-blur-md">
            <CardContent className="pt-6">
              <p className="text-xs text-slate-400 font-medium">Total Placed</p>
              <h3 className="text-2xl font-bold text-slate-100 mt-1">{analytics.totalSelected}</h3>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Creation forms */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Create Company */}
        <Card className="border border-slate-800 bg-slate-900/60 backdrop-blur-md">
          <CardHeader>
            <CardTitle>Register Company</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreateCompany} className="space-y-4">
              <Input label="Company Name" value={companyName} onChange={e => setCompanyName(e.target.value)} required />
              <Input label="Company Website" value={companyWebsite} onChange={e => setCompanyWebsite(e.target.value)} />
              <Button type="submit" variant="primary">Register Company</Button>
            </form>
          </CardContent>
        </Card>

        {/* Schedule Drive */}
        <Card className="border border-slate-800 bg-slate-900/60 backdrop-blur-md">
          <CardHeader>
            <CardTitle>Schedule Job Drive</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreateDrive} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">Company</label>
                <select
                  value={selectedCompanyId}
                  onChange={e => setSelectedCompanyId(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-lg bg-slate-950 border border-slate-700 text-slate-100 focus:outline-none focus:border-cyan-500"
                  required
                >
                  {companies.map(c => (
                    <option key={c._id} value={c._id}>{c.name}</option>
                  ))}
                </select>
              </div>

              <Input label="Drive Title" value={driveTitle} onChange={e => setDriveTitle(e.target.value)} required />
              <Input label="Job Role" value={driveRole} onChange={e => setDriveRole(e.target.value)} required />
              
              <div className="grid grid-cols-2 gap-4">
                <Input label="Package (LPA)" type="number" value={drivePkg} onChange={e => setDrivePkg(e.target.value)} required />
                <Input label="CGPA Cutoff" type="number" step="0.01" value={driveCgpa} onChange={e => setDriveCgpa(e.target.value)} />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <Input label="Eligible Branches (comma separated)" placeholder="E.g., CSE, ECE" value={driveBranches} onChange={e => setDriveBranches(e.target.value)} />
                <Input label="Target Batch Year" value={driveBatch} onChange={e => setDriveBatch(e.target.value)} required />
              </div>

              <Button type="submit" variant="primary">Schedule Drive</Button>
            </form>
          </CardContent>
        </Card>
      </div>

      {/* Applications list */}
      <Card className="border border-slate-800 bg-slate-900/60 backdrop-blur-md">
        <CardHeader>
          <CardTitle>Candidate Applications</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800 text-xs text-slate-400 uppercase">
                  <th className="py-3 px-4">Candidate</th>
                  <th className="py-3 px-4">Drive</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-850 text-sm text-slate-200">
                {applications.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-6 px-4 text-center text-slate-500">No applications received.</td>
                  </tr>
                ) : (
                  applications.map(app => (
                    <tr key={app._id} className="hover:bg-slate-800/20">
                      <td className="py-3.5 px-4 font-medium">
                        {app.student?.user?.displayName || `${app.student?.user?.firstName} ${app.student?.user?.lastName}`}
                        <span className="text-xs text-slate-400 block">Roll: {app.student?.rollNumber}</span>
                      </td>
                      <td className="py-3.5 px-4">
                        {app.placementDrive?.title} ({app.placementDrive?.company?.name})
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-cyan-400">
                        {app.status}
                      </td>
                      <td className="py-3.5 px-4 flex gap-2">
                        {app.status === "APPLIED" && (
                          <>
                            <Button variant="primary" onClick={() => handleUpdateStatus(app._id, "SHORTLISTED")}>Shortlist</Button>
                            <Button variant="secondary" onClick={() => handleUpdateStatus(app._id, "REJECTED")}>Reject</Button>
                          </>
                        )}
                        {app.status === "SHORTLISTED" && (
                          <Button variant="primary" onClick={() => handleUpdateStatus(app._id, "SELECTED")}>Mark Selected</Button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default PlacementOfficerConsole;

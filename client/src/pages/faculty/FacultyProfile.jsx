import React, { useState } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "../../components/Card";
import { Input } from "../../components/Form";
import Button from "../../components/Button";
import Alert from "../../components/Alert";
import useAuthStore from "../../store/authStore";
import apiClient from "../../api/client";
import { User, Shield, Key } from "lucide-react";
import { courseAllocation, timetable } from "../../api/endpoints";

const FacultyAllocationsAndTimetable = ({ facultyId }) => {
  const [allocations, setAllocations] = React.useState([]);
  const [timetableSlots, setTimetableSlots] = React.useState([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    if (facultyId) {
      loadDetails();
    }
  }, [facultyId]);

  const loadDetails = async () => {
    setLoading(true);
    const actualFacultyId = typeof facultyId === "object" && facultyId !== null ? facultyId._id : facultyId;
    try {
      const [allocRes, timetableRes] = await Promise.all([
        courseAllocation.listAllocations({ faculty: actualFacultyId, limit: 100 }),
        timetable.listTimetableEntries({ faculty: actualFacultyId, limit: 100 })
      ]);
      setAllocations(allocRes.data?.data || []);
      setTimetableSlots(timetableRes.data?.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="text-slate-400 py-4 animate-pulse">Loading allocations...</div>;

  return (
    <div className="space-y-4">
      <div>
        <h4 className="text-sm font-semibold text-slate-400 mb-2 uppercase">Allocated Subjects & Sections</h4>
        {allocations.length === 0 ? (
          <div className="text-slate-500 italic text-sm">No course allocations found.</div>
        ) : (
          <div className="grid grid-cols-1 gap-2">
            {allocations.map((alloc) => (
              <div key={alloc._id} className="p-2.5 bg-slate-800/40 border border-slate-800 rounded flex justify-between items-center text-sm">
                <div>
                  <span className="font-semibold text-slate-200">{alloc.course?.title || alloc.course?.name || "N/A"}</span>
                  <span className="text-xs text-slate-400 ml-2">({alloc.course?.code || "N/A"})</span>
                </div>
                <span className="px-2 py-0.5 bg-cyan-950 border border-cyan-800/40 text-cyan-400 font-semibold text-xs rounded">
                  Sem {alloc.semester} - Section {alloc.section}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="pt-4 border-t border-slate-800">
        <h4 className="text-sm font-semibold text-slate-400 mb-2 uppercase">Assigned Timetable</h4>
        {timetableSlots.length === 0 ? (
          <div className="text-slate-500 italic text-sm">No timetable slots assigned.</div>
        ) : (
          <div className="grid grid-cols-1 gap-2">
            {timetableSlots.map((slot) => (
              <div key={slot._id} className="p-2.5 bg-slate-800/40 border border-slate-800 rounded flex justify-between items-center text-xs text-slate-300">
                <div>
                  <span className="font-semibold text-slate-200">{slot.course?.title || slot.course?.name || "N/A"}</span>
                  <div className="text-[10px] text-slate-500 mt-1">
                    Day: {slot.dayOfWeek} | Time: {slot.startTime} - {slot.endTime} | Room: {slot.roomNumber || "N/A"}
                  </div>
                </div>
                <span className="px-1.5 py-0.5 bg-green-950 border border-green-800/40 text-green-400 font-semibold rounded">
                  Sec {slot.section}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

const FacultyProfile = () => {
  const user = useAuthStore((state) => state.user);
  
  // Password change states
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (newPassword !== confirmPassword) {
      setError("New passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      await apiClient.post("/auth/password-reset/confirm", {
        password: newPassword,
      });
      setSuccess("Password updated successfully.");
      setOldPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update password.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-100 flex items-center gap-2">
          <User className="w-8 h-8 text-cyan-400" /> Faculty Profile & Settings
        </h1>
        <p className="text-slate-400 mt-1">Manage your coordinator profile details and security settings</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Left Card: Profile Details */}
        <div className="md:col-span-2 space-y-6">
          <Card className="border border-slate-800 bg-slate-900/40">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <User className="w-5 h-5 text-cyan-400" /> Faculty Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-slate-300">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <span className="block text-xs font-semibold text-slate-500 uppercase">First Name</span>
                  <span className="text-slate-200 font-medium">{user?.firstName || user?.name?.split(" ")[0] || "N/A"}</span>
                </div>
                <div>
                  <span className="block text-xs font-semibold text-slate-500 uppercase">Last Name</span>
                  <span className="text-slate-200 font-medium">{user?.lastName || user?.name?.split(" ").slice(1).join(" ") || "N/A"}</span>
                </div>
              </div>

              <div>
                <span className="block text-xs font-semibold text-slate-500 uppercase">Email Address</span>
                <span className="text-slate-200 font-medium">{user?.email || "N/A"}</span>
              </div>

              <div className="grid grid-cols-2 gap-4 pt-2 border-t border-slate-800">
                <div>
                  <span className="block text-xs font-semibold text-slate-500 uppercase">Designation</span>
                  <span className="text-slate-200 font-medium">{user?.facultyProfile?.designation || "Assistant Professor"}</span>
                </div>
                <div>
                  <span className="block text-xs font-semibold text-slate-500 uppercase">Role</span>
                  <span className="text-slate-200 font-medium">{user?.role || "FACULTY"}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 pt-2 border-t border-slate-800">
                <div>
                  <span className="block text-xs font-semibold text-slate-500 uppercase">Department</span>
                  <span className="text-slate-200 font-medium">{user?.facultyProfile?.department?.name || "Information Technology"}</span>
                </div>
                <div>
                  <span className="block text-xs font-semibold text-slate-500 uppercase">School</span>
                  <span className="text-slate-200 font-medium">{user?.facultyProfile?.school?.name || user?.facultyProfile?.school || "SOET"}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 pt-2 border-t border-slate-800">
                <div>
                  <span className="block text-xs font-semibold text-slate-500 uppercase">Status</span>
                  <span className="text-slate-200 font-medium">Active</span>
                </div>
                <div>
                  <span className="block text-xs font-semibold text-slate-500 uppercase">Employee ID</span>
                  <span className="text-slate-200 font-medium">{user?.facultyProfile?.employeeId || "N/A"}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Allocated Subjects & Sections */}
          <Card className="border border-slate-800 bg-slate-900/40">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <User className="w-5 h-5 text-cyan-400" /> Allocated Subjects & Sections
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <FacultyAllocationsAndTimetable facultyId={user?.facultyProfile} />
            </CardContent>
          </Card>
        </div>

        {/* Right Card: Security Settings */}
        <div className="space-y-6">
          <Card className="border border-slate-800 bg-slate-900/40">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Shield className="w-5 h-5 text-cyan-400" /> Security Settings
              </CardTitle>
            </CardHeader>
            <CardContent>
              {error && <Alert type="error" className="mb-4">{error}</Alert>}
              {success && <Alert type="success" className="mb-4">{success}</Alert>}

              <form onSubmit={handlePasswordChange} className="space-y-4">
                <Input
                  label="Current Password"
                  type="password"
                  value={oldPassword}
                  onChange={(e) => setOldPassword(e.target.value)}
                  required
                />
                <Input
                  label="New Password"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                />
                <Input
                  label="Confirm New Password"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
                <Button type="submit" variant="primary" className="w-full" isLoading={loading}>
                  <Key className="w-4 h-4 mr-2" /> Update Password
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default FacultyProfile;

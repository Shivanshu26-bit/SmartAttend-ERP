import React, { useState } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "../../components/Card";
import { Input } from "../../components/Form";
import Button from "../../components/Button";
import Alert from "../../components/Alert";
import useAuthStore from "../../store/authStore";
import apiClient from "../../api/client";
import { User, Shield, Bell, Key } from "lucide-react";

const StudentProfile = () => {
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
          <User className="w-8 h-8 text-cyan-400" /> Account Profile & Settings
        </h1>
        <p className="text-slate-400 mt-1">Manage your student profile details and account security settings</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Left Card: Profile Details */}
        <div className="md:col-span-2 space-y-6">
          <Card className="border border-slate-800 bg-slate-900/40">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <User className="w-5 h-5 text-cyan-400" /> Student Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-slate-300">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <span className="block text-xs font-semibold text-slate-500 uppercase">First Name</span>
                  <span className="text-slate-200 font-medium">{user?.firstName || "N/A"}</span>
                </div>
                <div>
                  <span className="block text-xs font-semibold text-slate-500 uppercase">Last Name</span>
                  <span className="text-slate-200 font-medium">{user?.lastName || "N/A"}</span>
                </div>
              </div>

              <div>
                <span className="block text-xs font-semibold text-slate-500 uppercase">Email Address</span>
                <span className="text-slate-200 font-medium">{user?.email || "N/A"}</span>
              </div>

              <div className="grid grid-cols-2 gap-4 pt-2 border-t border-slate-800">
                <div>
                  <span className="block text-xs font-semibold text-slate-500 uppercase">Roll Number</span>
                  <span className="text-slate-200 font-medium">{user?.studentProfile?.rollNumber || "N/A"}</span>
                </div>
                <div>
                  <span className="block text-xs font-semibold text-slate-500 uppercase">Role</span>
                  <span className="text-slate-200 font-medium">{user?.role || "STUDENT"}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 pt-2 border-t border-slate-800">
                <div>
                  <span className="block text-xs font-semibold text-slate-500 uppercase">Department</span>
                  <span className="text-slate-200 font-medium">{user?.studentProfile?.department?.name || "Computer Science"}</span>
                </div>
                <div>
                  <span className="block text-xs font-semibold text-slate-500 uppercase">Current Term</span>
                  <span className="text-slate-200 font-medium">Academic Year 2026</span>
                </div>
              </div>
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

export default StudentProfile;

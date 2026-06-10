import React, { useState, useEffect } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "../../components/Card";
import { Input } from "../../components/Form";
import Button from "../../components/Button";
import Alert from "../../components/Alert";
import useAuthStore from "../../store/authStore";
import apiClient from "../../api/client";
import { settings } from "../../api/endpoints";
import { Shield, Key, Settings, User, Sliders } from "lucide-react";

const SystemSettings = () => {
  const user = useAuthStore((state) => state.user);
  
  // Password change states
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  // System parameters states
  const [systemSettings, setSystemSettings] = useState([]);
  const [settingsLoading, setSettingsLoading] = useState(false);
  const [settingsError, setSettingsError] = useState(null);
  const [settingsSuccess, setSettingsSuccess] = useState(null);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    setSettingsLoading(true);
    setSettingsError(null);
    try {
      const res = await settings.getSettings();
      setSystemSettings(res.data.data || []);
    } catch (err) {
      setSettingsError(err.response?.data?.message || "Failed to load system settings.");
    } finally {
      setSettingsLoading(false);
    }
  };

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

  const handleSettingChange = (key, newValue) => {
    setSystemSettings((prev) =>
      prev.map((s) => (s.key === key ? { ...s, value: newValue } : s))
    );
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setSettingsSuccess(null);
    setSettingsError(null);
    try {
      const payload = systemSettings.map((s) => ({
        key: s.key,
        value: isNaN(Number(s.value)) ? s.value : Number(s.value),
      }));
      await settings.updateSettings({ settings: payload });
      setSettingsSuccess("System settings saved successfully.");
    } catch (err) {
      setSettingsError(err.response?.data?.message || "Failed to save settings.");
    }
  };

  return (
    <div className="max-w-6xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-100 flex items-center gap-2">
          <Settings className="w-8 h-8 text-cyan-400" /> Admin Settings & Profile
        </h1>
        <p className="text-slate-400 mt-1">Configure system parameters and update administrative security details</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Columns: Profile Details & System Parameters */}
        <div className="lg:col-span-2 space-y-6">
          <Card className="border border-slate-800 bg-slate-900/40">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <User className="w-5 h-5 text-cyan-400" /> Administrative Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-slate-300">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <span className="block text-xs font-semibold text-slate-500 uppercase">First Name</span>
                  <span className="text-slate-200 font-medium">{user?.firstName || "System"}</span>
                </div>
                <div>
                  <span className="block text-xs font-semibold text-slate-500 uppercase">Last Name</span>
                  <span className="text-slate-200 font-medium">{user?.lastName || "Administrator"}</span>
                </div>
              </div>

              <div>
                <span className="block text-xs font-semibold text-slate-500 uppercase">Email Address</span>
                <span className="text-slate-200 font-medium">{user?.email || "admin@smartattend.edu"}</span>
              </div>

              <div className="grid grid-cols-2 gap-4 pt-2 border-t border-slate-800">
                <div>
                  <span className="block text-xs font-semibold text-slate-500 uppercase">User Role</span>
                  <span className="text-slate-200 font-medium">{user?.role || "ADMIN"}</span>
                </div>
                <div>
                  <span className="block text-xs font-semibold text-slate-500 uppercase">Access Group</span>
                  <span className="text-slate-200 font-medium">Root Super Admin</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* System Parameters Configuration */}
          <Card className="border border-slate-800 bg-slate-900/40">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Sliders className="w-5 h-5 text-cyan-400" /> System Parameters & Biometrics
              </CardTitle>
            </CardHeader>
            <CardContent>
              {settingsError && <Alert type="error" className="mb-4">{settingsError}</Alert>}
              {settingsSuccess && <Alert type="success" className="mb-4">{settingsSuccess}</Alert>}

              {settingsLoading ? (
                <div className="text-center py-6">
                  <div className="w-8 h-8 border-4 border-slate-700 border-t-cyan-500 rounded-full animate-spin mx-auto mb-3" />
                  <p className="text-slate-400">Loading configurations...</p>
                </div>
              ) : (
                <form onSubmit={handleSaveSettings} className="space-y-4">
                  {systemSettings.map((setting) => (
                    <div key={setting.key} className="p-4 bg-slate-800/20 border border-slate-800 rounded-lg space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="font-semibold text-slate-200 text-sm">{setting.key.replace(/_/g, " ")}</span>
                        <span className="text-xs font-mono text-cyan-500">{setting.key}</span>
                      </div>
                      <p className="text-xs text-slate-400">{setting.description}</p>
                      <Input
                        value={setting.value}
                        onChange={(e) => handleSettingChange(setting.key, e.target.value)}
                        className="mb-0 mt-1 max-w-xs"
                      />
                    </div>
                  ))}

                  <div className="flex justify-end pt-4 border-t border-slate-800">
                    <Button type="submit" variant="primary">
                      Save Configurations
                    </Button>
                  </div>
                </form>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Security Settings */}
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

export default SystemSettings;

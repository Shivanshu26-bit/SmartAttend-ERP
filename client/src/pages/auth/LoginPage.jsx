import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "../../components/Card";
import { Input } from "../../components/Form";
import Button from "../../components/Button";
import Alert from "../../components/Alert";
import useAuthStore from "../../store/authStore";
import { Eye, EyeOff, ShieldCheck } from "lucide-react";

const DEMO_ACCOUNTS = [
  { role: "Administrator", label: "Registrar Office", email: "registrar@university.edu", actualEmail: "admin@smartattend.edu", password: "Admin@123456", color: "cyan" },
  { role: "Faculty", label: "Dr. Amit Sharma", email: "amit.sharma@university.edu", actualEmail: "faculty1@smartattend.edu", password: "Faculty@123456", color: "green" },
  { role: "Student", label: "Priya Gupta", email: "priya.gupta@university.edu", actualEmail: "student1@smartattend.edu", password: "Student@123456", color: "violet" },
];

const colorClasses = {
  cyan: "bg-slate-900/60 border-cyan-500/20 hover:border-cyan-500/50 text-cyan-400 hover:bg-cyan-950/20",
  green: "bg-slate-900/60 border-emerald-500/20 hover:border-emerald-500/50 text-emerald-400 hover:bg-emerald-950/20",
  violet: "bg-slate-900/60 border-violet-500/20 hover:border-violet-500/50 text-violet-400 hover:bg-violet-950/20",
};

const LoginPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, loginWithGoogle, isLoading, error, clearError, isAuthenticated } = useAuthStore();
  const [formData, setFormData] = useState({ email: "", password: "" });
  const [validationErrors, setValidationErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    if (isAuthenticated) {
      navigate("/dashboard", { replace: true });
    }
  }, [isAuthenticated, navigate]);

  useEffect(() => {
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    document.body.appendChild(script);

    script.onload = () => {
      if (window.google) {
        window.google.accounts.id.initialize({
          client_id: import.meta.env.VITE_GOOGLE_CLIENT_ID || "mock-google-client-id",
          callback: handleGoogleCredentialResponse,
        });
        window.google.accounts.id.renderButton(
          document.getElementById("google-signin-btn"),
          { theme: "outline", size: "large", width: "100%" }
        );
      }
    };

    return () => {
      document.body.removeChild(script);
    };
  }, []);

  const handleGoogleCredentialResponse = async (response) => {
    clearError();
    const result = await loginWithGoogle(response.credential);
    if (result.success) {
      const from = location.state?.from?.pathname || "/dashboard";
      navigate(from, { replace: true });
    }
  };

  const handleMockGoogleLogin = async (role) => {
    clearError();
    const result = await loginWithGoogle(`mock-google-token-${role.toLowerCase()}-${role.toLowerCase()}@smartattend.edu`);
    if (result.success) {
      const from = location.state?.from?.pathname || "/dashboard";
      navigate(from, { replace: true });
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setValidationErrors((prev) => ({ ...prev, [name]: "" }));
    if (error) clearError();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    clearError();

    const errors = {};
    if (!formData.email) {
      errors.email = "Email address is required";
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      errors.email = "Please enter a valid email address";
    }
    if (!formData.password) {
      errors.password = "Password is required";
    } else if (formData.password.length < 6) {
      errors.password = "Password must be at least 6 characters";
    }

    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors);
      return;
    }

    const result = await login(formData.email, formData.password);
    if (result.success) {
      const from = location.state?.from?.pathname || "/dashboard";
      navigate(from, { replace: true });
    }
  };

  const fillDemo = (account) => {
    clearError();
    setValidationErrors({});
    setFormData({ email: account.actualEmail, password: account.password });
  };

  return (
    <div className="max-w-md mx-auto py-8">
      <Card className="w-full border-slate-800 bg-slate-900/60 backdrop-blur-md">
        <CardHeader className="text-center pb-4">
          <div className="flex justify-center mb-2">
            <div className="w-12 h-12 bg-cyan-500/10 border border-cyan-500/30 rounded-xl flex items-center justify-center shadow-[0_0_20px_rgba(6,182,212,0.15)]">
              <ShieldCheck className="w-7 h-7 text-cyan-400" />
            </div>
          </div>
          <CardTitle className="text-2xl font-bold text-slate-100">Smart Attendance System</CardTitle>
          <CardDescription className="text-slate-400 text-sm mt-1">Biometric Verification &amp; Geofencing</CardDescription>
        </CardHeader>
        <CardContent>
          {error && (
            <Alert type="error" className="mb-6">
              {error}
            </Alert>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <Input
              type="email"
              name="email"
              label="University Email"
              placeholder="username@university.edu"
              value={formData.email}
              onChange={handleChange}
              error={validationErrors.email}
              disabled={isLoading}
              required
            />

            <div className="mb-4 relative">
              <label className="block text-sm font-medium text-slate-300 mb-2">
                Password <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  placeholder="••••••••"
                  value={formData.password}
                  onChange={handleChange}
                  disabled={isLoading}
                  required
                  className={`w-full px-4 py-2.5 pr-10 rounded-lg bg-slate-900 border border-slate-700 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 ${validationErrors.password ? "border-red-500" : ""}`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-200 transition-colors"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
              {validationErrors.password && <p className="text-sm text-red-500 mt-1">{validationErrors.password}</p>}
            </div>

            <Button
              type="submit"
              variant="primary"
              size="md"
              isLoading={isLoading}
              disabled={isLoading}
              className="w-full bg-cyan-500 text-slate-950 font-bold hover:bg-cyan-400"
            >
              Sign In
            </Button>
            
            <div className="flex justify-between items-center text-xs mt-4 px-1">
              <button
                type="button"
                onClick={() => {
                  clearError();
                  navigate("/forgot-password");
                }}
                className="text-cyan-400 hover:text-cyan-300 transition-colors font-medium"
              >
                Forgot Password?
              </button>
              <button
                type="button"
                onClick={() => {
                  clearError();
                  navigate("/verify-email");
                }}
                className="text-slate-400 hover:text-slate-300 transition-colors font-medium"
              >
                Verify Email Address
              </button>
            </div>
          </form>

          <div className="mt-4">
            <div id="google-signin-btn" />
          </div>

          <div className="text-center mt-4 text-sm">
            <span className="text-slate-400">Don't have an account? </span>
            <button
              type="button"
              onClick={() => {
                clearError();
                navigate("/register");
              }}
              className="text-cyan-400 hover:text-cyan-300 font-medium transition-colors"
            >
              Sign Up
            </button>
          </div>

          {/* Demo Credentials Panel */}
          <div className="mt-6 pt-6 border-t border-slate-800">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3 text-center">
              Demo Credentials — click to fill
            </p>
            <div className="grid grid-cols-2 gap-2">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.role}
                  type="button"
                  onClick={() => fillDemo(acc)}
                  className={`text-left px-3 py-2.5 rounded-lg border text-xs font-medium transition-all ${colorClasses[acc.color]}`}
                >
                  <span className="block font-bold text-sm mb-0.5">{acc.role}</span>
                  <span className="block opacity-70 font-mono truncate">{acc.email}</span>
                </button>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default LoginPage;

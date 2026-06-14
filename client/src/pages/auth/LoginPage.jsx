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

const DEMO_ACCOUNTS = [
  { role: "Admin", email: "admin@smartattend.edu", password: "Admin@123456", color: "cyan" },
  { role: "Faculty", email: "faculty1@smartattend.edu", password: "Faculty@123456", color: "green" },
  { role: "Student", email: "student1@smartattend.edu", password: "Student@123456", color: "violet" },
  { role: "Parent", email: "parent@smartattend.edu", password: "Parent@123456", color: "amber" },
];

const colorClasses = {
  cyan: "bg-cyan-950/40 border-cyan-800/50 hover:border-cyan-600/70 text-cyan-300",
  green: "bg-green-950/40 border-green-800/50 hover:border-green-600/70 text-green-300",
  violet: "bg-violet-950/40 border-violet-800/50 hover:border-violet-600/70 text-violet-300",
  amber: "bg-amber-950/40 border-amber-800/50 hover:border-amber-600/70 text-amber-300",
};

const LoginPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, loginWithGoogle, isLoading, error, clearError, isAuthenticated } = useAuthStore();
  const [formData, setFormData] = useState({ email: "", password: "" });
  const [validationErrors, setValidationErrors] = useState({});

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
          client_id: "mock-google-client-id",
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
    const mockToken = `mock-google-token-${role.toLowerCase()}-${role.toLowerCase()}@smartattend.edu`;
    const result = await loginWithGoogle(mockToken);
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
    if (!formData.email) errors.email = "Email is required";
    if (!formData.password) errors.password = "Password is required";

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
    setFormData({ email: account.email, password: account.password });
  };

  return (
    <div>
      <Card className="w-full">
        <CardHeader>
          <CardTitle>Welcome Back</CardTitle>
          <CardDescription>Sign in to your SmartAttend account</CardDescription>
        </CardHeader>
        <CardContent>
          {error && (
            <Alert type="error" className="mb-6">
              {error}
            </Alert>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              type="email"
              name="email"
              label="Email"
              placeholder="your.email@university.edu"
              value={formData.email}
              onChange={handleChange}
              error={validationErrors.email}
              disabled={isLoading}
              required
            />

            <Input
              type="password"
              name="password"
              label="Password"
              placeholder="••••••••"
              value={formData.password}
              onChange={handleChange}
              error={validationErrors.password}
              disabled={isLoading}
              required
            />

            <Button
              type="submit"
              variant="primary"
              size="md"
              isLoading={isLoading}
              disabled={isLoading}
              className="w-full"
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

import React, { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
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

const ResetPasswordPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");
  const { confirmPasswordReset, isLoading, error, clearError } = useAuthStore();

  const [formData, setFormData] = useState({
    password: "",
    confirmPassword: "",
  });
  const [validationErrors, setValidationErrors] = useState({});
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    clearError();
  }, [clearError]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setValidationErrors((prev) => ({ ...prev, [name]: "" }));
    if (error) clearError();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    clearError();
    setValidationErrors({});

    if (!token) {
      setValidationErrors({ general: "Reset token is missing from the link" });
      return;
    }

    const errors = {};
    if (!formData.password) {
      errors.password = "New password is required";
    } else if (formData.password.length < 8) {
      errors.password = "Password must be at least 8 characters long";
    }

    if (formData.password !== formData.confirmPassword) {
      errors.confirmPassword = "Passwords do not match";
    }

    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors);
      return;
    }

    const result = await confirmPasswordReset(token, formData.password);
    if (result.success) {
      setSuccess(true);
    }
  };

  return (
    <div>
      <Card className="w-full">
        <CardHeader>
          <CardTitle>Reset Password</CardTitle>
          <CardDescription>
            Enter your new secure password below
          </CardDescription>
        </CardHeader>
        <CardContent>
          {validationErrors.general && (
            <Alert type="error" className="mb-6">
              {validationErrors.general}
            </Alert>
          )}

          {error && (
            <Alert type="error" className="mb-6">
              {error}
            </Alert>
          )}

          {success ? (
            <div className="space-y-6">
              <Alert type="success">
                Your password has been reset successfully! You can now sign in with your new password.
              </Alert>
              <Button
                type="button"
                variant="primary"
                size="md"
                className="w-full"
                onClick={() => navigate("/login")}
              >
                Go to Sign In
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {!token && (
                <Alert type="warning" className="mb-4">
                  No valid reset token was found in the URL. Please make sure you copied the entire link.
                </Alert>
              )}

              <Input
                type="password"
                name="password"
                label="New Password"
                placeholder="••••••••"
                value={formData.password}
                onChange={handleChange}
                error={validationErrors.password}
                disabled={isLoading || !token}
                required
              />

              <Input
                type="password"
                name="confirmPassword"
                label="Confirm Password"
                placeholder="••••••••"
                value={formData.confirmPassword}
                onChange={handleChange}
                error={validationErrors.confirmPassword}
                disabled={isLoading || !token}
                required
              />

              <Button
                type="submit"
                variant="primary"
                size="md"
                isLoading={isLoading}
                disabled={isLoading || !token}
                className="w-full"
              >
                Reset Password
              </Button>

              <div className="text-center pt-2">
                <button
                  type="button"
                  onClick={() => {
                    clearError();
                    navigate("/login");
                  }}
                  className="text-sm text-cyan-400 hover:text-cyan-300 font-medium transition-colors"
                >
                  Back to Sign In
                </button>
              </div>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default ResetPasswordPage;

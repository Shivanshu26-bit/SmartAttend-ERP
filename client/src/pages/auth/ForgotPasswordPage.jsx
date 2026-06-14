import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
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

const ForgotPasswordPage = () => {
  const navigate = useNavigate();
  const { requestPasswordReset, isLoading, error, clearError } = useAuthStore();
  const [email, setEmail] = useState("");
  const [success, setSuccess] = useState(false);
  const [validationError, setValidationError] = useState("");

  const handleChange = (e) => {
    setEmail(e.target.value);
    setValidationError("");
    if (error) clearError();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    clearError();
    setValidationError("");

    if (!email) {
      setValidationError("Email is required");
      return;
    }

    const result = await requestPasswordReset(email);
    if (result.success) {
      setSuccess(true);
    }
  };

  return (
    <div>
      <Card className="w-full">
        <CardHeader>
          <CardTitle>Forgot Password</CardTitle>
          <CardDescription>
            Enter your email to receive a password reset link
          </CardDescription>
        </CardHeader>
        <CardContent>
          {error && (
            <Alert type="error" className="mb-6">
              {error}
            </Alert>
          )}

          {success ? (
            <div className="space-y-6">
              <Alert type="success">
                If an account exists with that email address, a password reset link has been sent. Please check your inbox and spam folder.
              </Alert>
              <Button
                type="button"
                variant="secondary"
                size="md"
                className="w-full"
                onClick={() => navigate("/login")}
              >
                Back to Sign In
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <Input
                type="email"
                name="email"
                label="Email Address"
                placeholder="your.email@university.edu"
                value={email}
                onChange={handleChange}
                error={validationError}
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
                Send Reset Link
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

export default ForgotPasswordPage;

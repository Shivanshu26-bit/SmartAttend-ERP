import React, { useEffect, useState, useRef } from "react";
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

const VerifyEmailPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");
  const { confirmEmailVerification, requestEmailVerification, isLoading, error, clearError } = useAuthStore();

  const [verifying, setVerifying] = useState(!!token);
  const [success, setSuccess] = useState(false);
  const [email, setEmail] = useState("");
  const [requestSuccess, setRequestSuccess] = useState(false);
  const [validationError, setValidationError] = useState("");
  const autoVerifyRef = useRef(false);

  useEffect(() => {
    clearError();
  }, [clearError]);

  useEffect(() => {
    if (token && !autoVerifyRef.current) {
      autoVerifyRef.current = true;
      const verifyToken = async () => {
        setVerifying(true);
        const result = await confirmEmailVerification(token);
        setVerifying(false);
        if (result.success) {
          setSuccess(true);
        }
      };
      verifyToken();
    }
  }, [token, confirmEmailVerification]);

  const handleEmailChange = (e) => {
    setEmail(e.target.value);
    setValidationError("");
    if (error) clearError();
  };

  const handleRequestVerification = async (e) => {
    e.preventDefault();
    clearError();
    setValidationError("");

    if (!email) {
      setValidationError("Email is required");
      return;
    }

    const result = await requestEmailVerification(email);
    if (result.success) {
      setRequestSuccess(true);
    }
  };

  return (
    <div>
      <Card className="w-full">
        <CardHeader>
          <CardTitle>Email Verification</CardTitle>
          <CardDescription>
            {verifying
              ? "Verifying your email address..."
              : success
              ? "Verification Complete"
              : "Verify your email address to access your account"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {error && (
            <Alert type="error" className="mb-6">
              {error}
            </Alert>
          )}

          {verifying ? (
            <div className="flex flex-col items-center justify-center py-6">
              <div className="w-12 h-12 border-4 border-slate-700 border-t-cyan-500 rounded-full animate-spin mb-4" />
              <p className="text-slate-400 text-sm">Please wait while we confirm your email...</p>
            </div>
          ) : success ? (
            <div className="space-y-6">
              <Alert type="success">
                Thank you! Your email address has been successfully verified. You can now access all smart attendance features.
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
          ) : requestSuccess ? (
            <div className="space-y-6">
              <Alert type="success">
                A verification link has been sent to your email. Please check your inbox and click the link to verify your email.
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
            <div className="space-y-6">
              {token && error && (
                <Alert type="warning" className="mb-4">
                  The verification link might have expired or is invalid. You can request a new one below.
                </Alert>
              )}

              <form onSubmit={handleRequestVerification} className="space-y-4">
                <Input
                  type="email"
                  name="email"
                  label="Email Address"
                  placeholder="your.email@university.edu"
                  value={email}
                  onChange={handleEmailChange}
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
                  Send Verification Link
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
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default VerifyEmailPage;

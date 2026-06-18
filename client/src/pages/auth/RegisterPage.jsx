import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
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
import { Eye, EyeOff, ShieldCheck, UserPlus } from "lucide-react";

const RegisterPage = () => {
  const navigate = useNavigate();
  const { register, isLoading, error, clearError } = useAuthStore();
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    rollNumber: "",
    phone: "",
    password: "",
    confirmPassword: "",
  });
  const [validationErrors, setValidationErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [successMsg, setSuccessMsg] = useState(null);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setValidationErrors((prev) => ({ ...prev, [name]: "" }));
    if (error) clearError();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    clearError();
    setSuccessMsg(null);

    const errors = {};
    if (!formData.firstName.trim()) errors.firstName = "First name is required";
    if (!formData.lastName.trim()) errors.lastName = "Last name is required";
    
    if (!formData.email) {
      errors.email = "Email address is required";
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      errors.email = "Please enter a valid email address";
    }

    if (!formData.rollNumber.trim()) {
      errors.rollNumber = "Roll number is required";
    } else if (!/^[A-Z0-9-]+$/i.test(formData.rollNumber.trim())) {
      errors.rollNumber = "Roll number can only contain letters, numbers, and hyphens";
    }

    if (!formData.password) {
      errors.password = "Password is required";
    } else {
      if (formData.password.length < 10) {
        errors.password = "Password must be at least 10 characters long";
      }
      if (!/[a-z]/.test(formData.password)) {
        errors.password = "Password must contain at least one lowercase letter";
      }
      if (!/[A-Z]/.test(formData.password)) {
        errors.password = "Password must contain at least one uppercase letter";
      }
      if (!/[0-9]/.test(formData.password)) {
        errors.password = "Password must contain at least one number";
      }
      if (!/[^A-Za-z0-9]/.test(formData.password)) {
        errors.password = "Password must contain at least one special character";
      }
    }

    if (formData.password !== formData.confirmPassword) {
      errors.confirmPassword = "Passwords do not match";
    }

    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors);
      return;
    }

    const result = await register({
      email: formData.email,
      password: formData.password,
      firstName: formData.firstName,
      lastName: formData.lastName,
      rollNumber: formData.rollNumber.toUpperCase(),
      phone: formData.phone,
    });

    if (result.success) {
      setSuccessMsg("Registration successful! You can now log in.");
      setTimeout(() => {
        navigate("/login");
      }, 2000);
    }
  };

  return (
    <div className="max-w-md mx-auto py-8">
      <Card className="w-full border-slate-800 bg-slate-900/60 backdrop-blur-md">
        <CardHeader className="text-center pb-4">
          <div className="flex justify-center mb-2">
            <div className="w-12 h-12 bg-cyan-500/10 border border-cyan-500/30 rounded-xl flex items-center justify-center shadow-[0_0_20px_rgba(6,182,212,0.15)]">
              <UserPlus className="w-7 h-7 text-cyan-400" />
            </div>
          </div>
          <CardTitle className="text-2xl font-bold text-slate-100">Student Sign Up</CardTitle>
          <CardDescription className="text-slate-400 text-sm mt-1">Create an account to enroll your biometric profile</CardDescription>
        </CardHeader>
        <CardContent>
          {error && (
            <Alert type="error" className="mb-6" onClose={clearError}>
              {error}
            </Alert>
          )}

          {successMsg && (
            <Alert type="success" className="mb-6">
              {successMsg}
            </Alert>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <Input
                type="text"
                name="firstName"
                label="First Name"
                placeholder="Priya"
                value={formData.firstName}
                onChange={handleChange}
                error={validationErrors.firstName}
                disabled={isLoading}
              />
              <Input
                type="text"
                name="lastName"
                label="Last Name"
                placeholder="Gupta"
                value={formData.lastName}
                onChange={handleChange}
                error={validationErrors.lastName}
                disabled={isLoading}
              />
            </div>

            <Input
              type="email"
              name="email"
              label="University Email"
              placeholder="priya.gupta@university.edu"
              value={formData.email}
              onChange={handleChange}
              error={validationErrors.email}
              disabled={isLoading}
            />

            <Input
              type="text"
              name="rollNumber"
              label="Roll Number"
              placeholder="CS-2026-001"
              value={formData.rollNumber}
              onChange={handleChange}
              error={validationErrors.rollNumber}
              disabled={isLoading}
            />

            <Input
              type="text"
              name="phone"
              label="Phone (Optional)"
              placeholder="+919876543210"
              value={formData.phone}
              onChange={handleChange}
              error={validationErrors.phone}
              disabled={isLoading}
            />

            <div className="relative">
              <Input
                type={showPassword ? "text" : "password"}
                name="password"
                label="Password"
                placeholder="••••••••••••"
                value={formData.password}
                onChange={handleChange}
                error={validationErrors.password}
                disabled={isLoading}
              />
              <button
                type="button"
                className="absolute right-3 top-[38px] text-slate-400 hover:text-slate-200"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>

            <div className="relative">
              <Input
                type={showConfirmPassword ? "text" : "password"}
                name="confirmPassword"
                label="Confirm Password"
                placeholder="••••••••••••"
                value={formData.confirmPassword}
                onChange={handleChange}
                error={validationErrors.confirmPassword}
                disabled={isLoading}
              />
              <button
                type="button"
                className="absolute right-3 top-[38px] text-slate-400 hover:text-slate-200"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              >
                {showConfirmPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>

            <div className="text-xs text-slate-500 space-y-1 bg-slate-950/40 p-3 rounded-lg border border-slate-800/60">
              <span className="font-semibold text-slate-400">Password requirements:</span>
              <ul className="list-disc pl-4 grid grid-cols-2 gap-x-2">
                <li>At least 10 characters</li>
                <li>One uppercase letter</li>
                <li>One lowercase letter</li>
                <li>One number</li>
                <li>One special char</li>
              </ul>
            </div>

            <Button
              type="submit"
              variant="primary"
              className="w-full bg-gradient-to-r from-cyan-500 to-emerald-500 text-slate-950 font-bold hover:opacity-95"
              disabled={isLoading}
            >
              {isLoading ? "Signing Up..." : "Sign Up"}
            </Button>
          </form>

          <div className="text-center mt-6 text-sm">
            <span className="text-slate-400">Already have an account? </span>
            <Link to="/login" className="text-cyan-400 hover:text-cyan-300 font-medium transition-colors">
              Sign In
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default RegisterPage;

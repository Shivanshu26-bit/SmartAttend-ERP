import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardHeader, CardTitle, CardContent } from "../../components/Card";
import { Input, Textarea, Select } from "../../components/Form";
import Button from "../../components/Button";
import Alert from "../../components/Alert";
import { enrollment, odLeave } from "../../api/endpoints";
import useAuthStore from "../../store/authStore";
import { Calendar, FileText, ArrowLeft, CheckCircle2 } from "lucide-react";

const SubmitODRequest = () => {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);

  const [courses, setCourses] = useState([]);
  const [coursesLoading, setCoursesLoading] = useState(true);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  // Form states
  const [selectedCourse, setSelectedCourse] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [reason, setReason] = useState("");
  const [supportingDocument, setSupportingDocument] = useState("");
  const [fileName, setFileName] = useState("");

  useEffect(() => {
    if (user?.studentProfile) {
      loadEnrolledCourses();
    }
  }, [user]);

  const loadEnrolledCourses = async () => {
    setCoursesLoading(true);
    try {
      const res = await enrollment.listEnrollments({ student: user.studentProfile, limit: 100 });
      const enrollmentList = res.data?.data || [];
      const extractedCourses = enrollmentList
        .map((e) => e.course)
        .filter(Boolean);
      
      setCourses(extractedCourses);
      if (extractedCourses.length > 0) {
        setSelectedCourse(extractedCourses[0]._id);
      }
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load enrolled courses.");
    } finally {
      setCoursesLoading(false);
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        setError("File size must be less than 5MB.");
        return;
      }
      setFileName(file.name);
      const reader = new FileReader();
      reader.onloadend = () => {
        setSupportingDocument(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (!selectedCourse) {
      setError("Please select a course.");
      return;
    }
    if (!startDate || !endDate) {
      setError("Please specify both start and end dates.");
      return;
    }
    if (new Date(startDate) > new Date(endDate)) {
      setError("Start date cannot be after end date.");
      return;
    }
    if (!reason || reason.trim().length < 5) {
      setError("Please provide a reason (minimum 5 characters).");
      return;
    }

    setSubmitLoading(true);
    try {
      await odLeave.submitRequest({
        course: selectedCourse,
        startDate,
        endDate,
        reason,
        supportingDocument,
      });
      setSuccess(true);
      setTimeout(() => {
        navigate("/student/od-requests");
      }, 2000);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to submit OD request.");
    } finally {
      setSubmitLoading(false);
    }
  };

  if (success) {
    return (
      <div className="max-w-xl mx-auto mt-12 text-center">
        <Card className="border border-green-500/30 bg-slate-900/60 backdrop-blur-md">
          <CardContent className="py-12">
            <div className="w-16 h-16 bg-green-500/20 text-green-400 rounded-full flex items-center justify-center mx-auto mb-6">
              <CheckCircle2 className="w-10 h-10" />
            </div>
            <h2 className="text-2xl font-bold text-slate-100 mb-2">Request Submitted!</h2>
            <p className="text-slate-400 mb-6">Your On-Duty Leave request has been submitted successfully for verification.</p>
            <p className="text-sm text-slate-500">Redirecting to your request history...</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <button
            onClick={() => navigate("/student/od-requests")}
            className="flex items-center gap-2 text-slate-400 hover:text-slate-200 transition-colors text-sm mb-2"
          >
            <ArrowLeft className="w-4 h-4" /> Back to History
          </button>
          <h1 className="text-3xl font-bold text-slate-100">Submit OD Request</h1>
          <p className="text-slate-400 mt-1">Apply for On-Duty leave exceptions for your courses</p>
        </div>
      </div>

      <Card className="border border-slate-800 bg-slate-900/60 backdrop-blur-md">
        <CardContent className="pt-6">
          {error && <Alert type="error" className="mb-6" title="Error">{error}</Alert>}

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                Course <span className="text-red-500">*</span>
              </label>
              {coursesLoading ? (
                <div className="h-11 w-full bg-slate-800 animate-pulse rounded-lg" />
              ) : courses.length === 0 ? (
                <div className="text-sm text-yellow-500 bg-yellow-500/10 border border-yellow-500/20 p-3 rounded-lg">
                  You are not enrolled in any courses to apply for OD.
                </div>
              ) : (
                <select
                  value={selectedCourse}
                  onChange={(e) => setSelectedCourse(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-lg bg-slate-950 border border-slate-700 text-slate-100 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500"
                  required
                >
                  {courses.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.name} ({c.code})
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label="Start Date"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                required
              />
              <Input
                label="End Date"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                required
              />
            </div>

            <Textarea
              label="Reason for OD Leave"
              placeholder="Provide a detailed reason (e.g., attending conference, university sports event, external exam)"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              required
              rows={4}
            />

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                Supporting Document
              </label>
              <div className="border-2 border-dashed border-slate-700 hover:border-cyan-500/50 rounded-lg p-6 transition-all bg-slate-950/40 relative">
                <input
                  type="file"
                  id="supporting-doc"
                  onChange={handleFileChange}
                  accept=".pdf,.png,.jpg,.jpeg"
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
                <div className="text-center">
                  <FileText className="w-10 h-10 text-slate-500 mx-auto mb-2" />
                  <p className="text-sm text-slate-300 font-medium">
                    {fileName ? `Selected: ${fileName}` : "Click or drag to upload document"}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    Accepts PDF, PNG, JPG (Max 5MB)
                  </p>
                </div>
              </div>
            </div>

            <div className="flex gap-4 pt-4 justify-end">
              <Button
                type="button"
                variant="secondary"
                onClick={() => navigate("/student/od-requests")}
                disabled={submitLoading}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="primary"
                isLoading={submitLoading}
                disabled={courses.length === 0}
              >
                Submit Request
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

export default SubmitODRequest;

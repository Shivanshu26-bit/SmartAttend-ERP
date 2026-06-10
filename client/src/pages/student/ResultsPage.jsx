import React, { useEffect, useState } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "../../components/Card";
import Button from "../../components/Button";
import Alert from "../../components/Alert";
import { gradebook } from "../../api/endpoints";
import { GraduationCap, Award, BookOpen, Printer, RefreshCw, Layers } from "lucide-react";

export default function ResultsPage() {
  const [transcriptData, setTranscriptData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [printMode, setPrintMode] = useState(false);

  useEffect(() => {
    loadTranscript();
  }, []);

  const loadTranscript = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await gradebook.getTranscript();
      setTranscriptData(res.data.data || null);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load academic results & transcripts.");
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => {
    setPrintMode(true);
    setTimeout(() => {
      window.print();
    }, 500);
  };

  if (printMode && transcriptData) {
    return (
      <div className="bg-white text-slate-900 p-8 min-h-screen flex flex-col justify-between print:p-0 print:m-0" id="print-area">
        <div className="text-center border-b-2 border-slate-900 pb-4 mb-8">
          <h1 className="text-2xl font-bold uppercase tracking-wide">SmartAttend University</h1>
          <p className="text-sm font-medium text-slate-600">Official Academic Transcript</p>
          <p className="text-xs text-slate-500 mt-1">Grade sheet for all completed semesters</p>
        </div>

        <div className="flex justify-between text-sm mb-6">
          <div>
            <strong>Cumulative GPA (CGPA):</strong> {transcriptData.cgpa}
          </div>
          <div>
            <strong>Total Credits Earned:</strong> {transcriptData.totalCredits}
          </div>
        </div>

        <div className="space-y-6">
          {transcriptData.terms?.map((term, index) => (
            <div key={index} className="border border-slate-300 p-4 rounded-lg">
              <h3 className="font-bold text-slate-800 border-b border-slate-200 pb-1 mb-3">
                {term.termInfo?.name} (Academic Year: {term.termInfo?.academicYear})
              </h3>
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-300 text-slate-600 font-semibold">
                    <th className="py-2">Course Code</th>
                    <th className="py-2">Course Title</th>
                    <th className="py-2 text-center">Credits</th>
                    <th className="py-2 text-center">Grade</th>
                    <th className="py-2 text-center">Grade Points</th>
                  </tr>
                </thead>
                <tbody>
                  {term.courses?.map((c, i) => (
                    <tr key={i} className="border-b border-slate-200 text-slate-800">
                      <td className="py-2 font-mono">{c.courseCode}</td>
                      <td className="py-2">{c.courseTitle}</td>
                      <td className="py-2 text-center">{c.credits}</td>
                      <td className="py-2 text-center font-bold">{c.grade}</td>
                      <td className="py-2 text-center">{c.gradePoints}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="text-right text-xs font-semibold text-slate-700 mt-2">
                Semester SGPA: {term.sgpa}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-12 flex justify-between items-end">
          <div className="text-[10px] text-slate-400">
            * This document is generated electronically by the SmartAttend ERP registrar office.
          </div>
          <div className="text-center border-t border-slate-900 pt-2 px-8 min-w-[180px]">
            <p className="font-bold text-xs">Registrar / Controller of Exams</p>
          </div>
        </div>

        <div className="mt-8 flex gap-4 no-print">
          <Button variant="primary" onClick={() => window.print()} className="gap-2">
            <Printer className="w-4 h-4" /> Print PDF
          </Button>
          <Button variant="secondary" onClick={() => setPrintMode(false)}>
            Back to Portal
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-100 flex items-center gap-2">
            <GraduationCap className="w-8 h-8 text-cyan-400" /> Academic Results & Transcripts
          </h1>
          <p className="text-slate-400 mt-2">View your grades, compute cumulative GPAs, and print official grade sheets</p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={loadTranscript} disabled={loading}>
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          </Button>
          {transcriptData && (
            <Button variant="primary" onClick={handlePrint} className="gap-1.5">
              <Printer className="w-4 h-4" /> Print Transcript
            </Button>
          )}
        </div>
      </div>

      {error && <Alert type="error" className="mb-6">{error}</Alert>}

      {loading ? (
        <div className="text-center py-16">
          <div className="w-10 h-10 border-4 border-slate-700 border-t-cyan-500 rounded-full animate-spin mx-auto mb-4" />
          <p className="text-slate-400">Loading transcript tracker...</p>
        </div>
      ) : !transcriptData || transcriptData.terms?.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center text-slate-500">
            <GraduationCap className="w-12 h-12 mx-auto mb-4 opacity-25" />
            <p className="font-semibold text-slate-300">No Grades Registered</p>
            <p className="text-sm text-slate-500 mt-1">You do not have any grades recorded in the Gradebook yet.</p>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Tracker Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <Card className="bg-gradient-to-br from-cyan-950/40 to-slate-900 border border-cyan-500/10 shadow-lg">
              <CardContent className="pt-6">
                <div className="flex justify-between items-center">
                  <div>
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Cumulative GPA (CGPA)</span>
                    <h2 className="text-4xl font-extrabold text-cyan-400 mt-1 font-mono">{transcriptData.cgpa}</h2>
                  </div>
                  <div className="w-12 h-12 bg-cyan-600/20 text-cyan-400 rounded-lg flex items-center justify-center">
                    <Award className="w-6 h-6" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="flex justify-between items-center">
                  <div>
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Credits Earned</span>
                    <h2 className="text-4xl font-extrabold text-slate-200 mt-1 font-mono">{transcriptData.totalCredits}</h2>
                  </div>
                  <div className="w-12 h-12 bg-slate-800 text-slate-400 rounded-lg flex items-center justify-center">
                    <BookOpen className="w-6 h-6" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="flex justify-between items-center">
                  <div>
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Completed Semesters</span>
                    <h2 className="text-4xl font-extrabold text-slate-200 mt-1 font-mono">{transcriptData.terms?.length}</h2>
                  </div>
                  <div className="w-12 h-12 bg-slate-800 text-slate-400 rounded-lg flex items-center justify-center">
                    <Layers className="w-6 h-6" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Semesters list */}
          <div className="space-y-6">
            {transcriptData.terms?.map((term, idx) => (
              <Card key={idx} className="border border-slate-850 bg-slate-900/30">
                <CardHeader className="flex flex-row justify-between items-center border-b border-slate-850">
                  <CardTitle className="text-base font-bold text-slate-200">
                    {term.termInfo?.name} (AY: {term.termInfo?.academicYear})
                  </CardTitle>
                  <span className="text-sm font-semibold text-cyan-400 font-mono">
                    Semester SGPA: {term.sgpa}
                  </span>
                </CardHeader>
                <CardContent className="pt-4">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left">
                      <thead>
                        <tr className="border-b border-slate-850 text-xs uppercase font-semibold text-slate-500 tracking-wider">
                          <th className="px-4 py-3">Course Code</th>
                          <th className="px-4 py-3">Course Title</th>
                          <th className="px-4 py-3 text-center">Credits</th>
                          <th className="px-4 py-3 text-center">Marks (Mid / End)</th>
                          <th className="px-4 py-3 text-center">Total (100)</th>
                          <th className="px-4 py-3 text-center">Grade</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-850 text-slate-300 text-sm">
                        {term.courses?.map((c, i) => (
                          <tr key={i} className="hover:bg-slate-900/10 transition-colors">
                            <td className="px-4 py-3 font-mono text-xs text-slate-400">{c.courseCode}</td>
                            <td className="px-4 py-3 font-medium text-slate-200">{c.courseTitle}</td>
                            <td className="px-4 py-3 text-center font-mono">{c.credits}</td>
                            <td className="px-4 py-3 text-center text-xs text-slate-400 font-mono">
                              {c.midTermMarks} / {c.endTermMarks}
                            </td>
                            <td className="px-4 py-3 text-center font-mono font-bold">{c.totalMarks}</td>
                            <td className="px-4 py-3 text-center">
                              <span className={`px-2 py-0.5 rounded text-xs font-bold ${
                                c.grade === "F" || c.grade === "AB" ? "bg-red-500/20 text-red-400 border border-red-500/10" : "bg-green-500/20 text-green-400 border border-green-500/10"
                              }`}>
                                {c.grade}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

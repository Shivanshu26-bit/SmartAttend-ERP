import React from "react";

export default function AttendanceResult({ status, details, onClose }) {
  return (
    <div className="max-w-xl mx-auto mt-8">
      <div
        className={`p-6 rounded-lg ${status === "success" ? "bg-green-900/30" : "bg-red-900/30"}`}
      >
        <h2 className="text-2xl font-bold text-slate-100 mb-2">
          {status === "success" ? "Attendance Marked" : "Attendance Failed"}
        </h2>
        <p className="text-slate-300 mb-4">
          {details ||
            (status === "success"
              ? "Your attendance was recorded successfully."
              : "Verification failed. See reasons below.")}
        </p>
        {details && typeof details === "object" && (
          <pre className="text-sm text-slate-400 bg-slate-800 p-3 rounded">
            {JSON.stringify(details, null, 2)}
          </pre>
        )}
        <div className="mt-4 text-right">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded bg-slate-700 hover:bg-slate-600 text-slate-100"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

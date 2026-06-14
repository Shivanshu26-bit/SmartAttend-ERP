import React from "react";

const Input = ({ label, error, helperText, className = "", ...props }) => (
  <div className="mb-4">
    {label && (
      <label className="block text-sm font-medium text-slate-300 mb-2">
        {label}
        {props.required && <span className="text-red-500 ml-1">*</span>}
      </label>
    )}
    <input
      className={`w-full px-4 py-2.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 ${error ? "border-red-500" : ""} ${className}`}
      {...props}
    />
    {error && <p className="text-sm text-red-500 mt-1">{error}</p>}
    {helperText && !error && (
      <p className="text-sm text-slate-400 mt-1">{helperText}</p>
    )}
  </div>
);

const Textarea = ({
  label,
  error,
  helperText,
  rows = 4,
  className = "",
  ...props
}) => (
  <div className="mb-4">
    {label && (
      <label className="block text-sm font-medium text-slate-300 mb-2">
        {label}
        {props.required && <span className="text-red-500 ml-1">*</span>}
      </label>
    )}
    <textarea
      rows={rows}
      className={`w-full px-4 py-2.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 ${error ? "border-red-500" : ""} ${className}`}
      {...props}
    />
    {error && <p className="text-sm text-red-500 mt-1">{error}</p>}
    {helperText && !error && (
      <p className="text-sm text-slate-400 mt-1">{helperText}</p>
    )}
  </div>
);

const Select = ({
  label,
  error,
  helperText,
  options = [],
  className = "",
  ...props
}) => (
  <div className="mb-4">
    {label && (
      <label className="block text-sm font-medium text-slate-300 mb-2">
        {label}
        {props.required && <span className="text-red-500 ml-1">*</span>}
      </label>
    )}
    <select
      className={`w-full px-4 py-2.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-100 focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 ${error ? "border-red-500" : ""} ${className}`}
      {...props}
    >
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
    {error && <p className="text-sm text-red-500 mt-1">{error}</p>}
    {helperText && !error && (
      <p className="text-sm text-slate-400 mt-1">{helperText}</p>
    )}
  </div>
);

export { Input, Textarea, Select };

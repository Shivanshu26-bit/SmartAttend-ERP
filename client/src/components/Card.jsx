import React from "react";

const Card = ({ children, className = "", ...props }) => (
  <div className={`card card-hover p-6 ${className}`} {...props}>
    {children}
  </div>
);

const CardHeader = ({ children, className = "" }) => (
  <div className={`mb-6 ${className}`}>{children}</div>
);

const CardTitle = ({ children, className = "" }) => (
  <h2 className={`text-xl font-bold text-slate-100 ${className}`}>
    {children}
  </h2>
);

const CardDescription = ({ children, className = "" }) => (
  <p className={`text-sm text-slate-400 mt-2 ${className}`}>{children}</p>
);

const CardContent = ({ children, className = "" }) => (
  <div className={className}>{children}</div>
);

const CardFooter = ({ children, className = "" }) => (
  <div
    className={`mt-6 pt-6 border-t border-slate-800 flex gap-4 ${className}`}
  >
    {children}
  </div>
);

export {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
};

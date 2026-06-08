import React from "react";
import { AlertCircle, CheckCircle, Info, XCircle } from "lucide-react";

const Alert = ({
  children,
  type = "info",
  title,
  className = "",
  ...props
}) => {
  const typeStyles = {
    info: "bg-blue-900/20 border-blue-700 text-blue-200",
    success: "bg-green-900/20 border-green-700 text-green-200",
    warning: "bg-yellow-900/20 border-yellow-700 text-yellow-200",
    error: "bg-red-900/20 border-red-700 text-red-200",
  };

  const icons = {
    info: <Info className="w-5 h-5" />,
    success: <CheckCircle className="w-5 h-5" />,
    warning: <AlertCircle className="w-5 h-5" />,
    error: <XCircle className="w-5 h-5" />,
  };

  return (
    <div
      className={`rounded-lg border p-4 flex gap-3 ${typeStyles[type]} ${className}`}
      {...props}
    >
      <div className="flex-shrink-0 pt-0.5">{icons[type]}</div>
      <div className="flex-1">
        {title && <p className="font-semibold mb-1">{title}</p>}
        {children}
      </div>
    </div>
  );
};

export default Alert;

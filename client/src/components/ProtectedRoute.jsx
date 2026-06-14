import React, { useEffect, useRef } from "react";
import { Navigate, useLocation } from "react-router-dom";
import useAuthStore from "../store/authStore";

const ProtectedRoute = ({ children, requiredRole = null }) => {
  const { isAuthenticated, user } = useAuthStore();
  const getCurrentUser = useAuthStore((state) => state.getCurrentUser);
  const location = useLocation();

  // Use a ref so the effect only fires once on mount (not every time
  // getCurrentUser reference changes due to Zustand re-renders)
  const fetchedRef = useRef(false);
  const [isLoading, setIsLoading] = React.useState(
    isAuthenticated && !user
  );

  useEffect(() => {
    if (isAuthenticated && !user && !fetchedRef.current) {
      fetchedRef.current = true;
      getCurrentUser().finally(() => setIsLoading(false));
    } else if (!isAuthenticated || user) {
      setIsLoading(false);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-slate-700 border-t-cyan-500 rounded-full animate-spin mx-auto mb-4" />
          <p className="text-slate-400">Loading...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // If authenticated but user failed to load → back to login (token likely expired)
  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (requiredRole && user.role !== requiredRole) {
    if (user.role === "ADMIN") {
      return <Navigate to="/admin/dashboard" replace />;
    }
    if (user.role === "FACULTY") {
      return <Navigate to="/faculty/dashboard" replace />;
    }
    if (user.role === "PARENT") {
      return <Navigate to="/parent/dashboard" replace />;
    }
    if (user.role === "PLACEMENT_OFFICER") {
      return <Navigate to="/placement/console" replace />;
    }
    return <Navigate to="/student/dashboard" replace />;
  }

  return children;
};

export default ProtectedRoute;

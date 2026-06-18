import React, { useState, useEffect } from "react";
import { Menu, Download } from "lucide-react";
import Button from "./Button";

const Navbar = ({ toggleSidebar, user }) => {
  const [deferredPrompt, setDeferredPrompt] = useState(null);

  useEffect(() => {
    const handler = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  const handleInstall = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === "accepted") {
        setDeferredPrompt(null);
      }
    }
  };

  return (
    <nav className="h-16 bg-slate-900 border-b border-slate-800 flex items-center justify-between px-6 sticky top-0 z-40">
      <div className="flex items-center gap-4">
        <button
          onClick={toggleSidebar}
          className="text-slate-400 hover:text-slate-300 lg:hidden"
        >
          <Menu className="w-5 h-5" />
        </button>
        <h1 className="text-lg font-bold text-primary-500">Smart Attendance System</h1>
      </div>
      <div className="flex items-center gap-4">
        {deferredPrompt && (
          <Button
            variant="secondary"
            size="sm"
            onClick={handleInstall}
            className="hidden sm:flex items-center gap-1.5 border border-primary-500/30 text-primary-400 hover:bg-primary-500/10 text-xs py-1"
          >
            <Download className="w-3.5 h-3.5" />
            Install App
          </Button>
        )}
        {user && (
          <div className="text-right hidden sm:block">
            <p className="text-sm font-medium text-slate-100">
              {user.displayName}
            </p>
            <p className="text-xs text-slate-400 capitalize">{user.role}</p>
          </div>
        )}
        <div className="w-10 h-10 rounded-full bg-primary-500/10 border border-primary-500/30 flex items-center justify-center">
          <span className="text-sm font-bold text-primary-400">
            {user?.firstName?.[0]}
            {user?.lastName?.[0]}
          </span>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;

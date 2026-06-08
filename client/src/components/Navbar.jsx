import React from "react";
import { Menu, X } from "lucide-react";

const Navbar = ({ toggleSidebar, user }) => (
  <nav className="h-16 bg-slate-900 border-b border-slate-800 flex items-center justify-between px-6 sticky top-0 z-40">
    <div className="flex items-center gap-4">
      <button
        onClick={toggleSidebar}
        className="text-slate-400 hover:text-slate-300 lg:hidden"
      >
        <Menu className="w-5 h-5" />
      </button>
      <h1 className="text-lg font-bold text-cyan-400">SmartAttend ERP</h1>
    </div>
    <div className="flex items-center gap-4">
      {user && (
        <div className="text-right hidden sm:block">
          <p className="text-sm font-medium text-slate-100">
            {user.displayName}
          </p>
          <p className="text-xs text-slate-400 capitalize">{user.role}</p>
        </div>
      )}
      <div className="w-10 h-10 rounded-full bg-cyan-600/30 border border-cyan-600 flex items-center justify-center">
        <span className="text-sm font-bold text-cyan-400">
          {user?.firstName?.[0]}
          {user?.lastName?.[0]}
        </span>
      </div>
    </div>
  </nav>
);

export default Navbar;

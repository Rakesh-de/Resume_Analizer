"use client";

import {
  Menu,
  LogOut,
  UserRound
} from "lucide-react";

export default function Navbar({
  user,
  onMenuClick,
  onLogout
}) {
  const initials = (user?.name || "Student")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join("");

  return (
    <header className="dashboard-navbar">

      <div className="navbar-left">

        <button
          className="menu-button"
          onClick={onMenuClick}
          aria-label="Open navigation"
        >
          <Menu size={22} />
        </button>

        <div>
          <p className="navbar-breadcrumb">
            Workspace / Dashboard
          </p>

          <h2>Overview</h2>
        </div>

      </div>

      <div className="navbar-right">

        <div className="navbar-user">

          <div className="user-avatar">
            {initials || <UserRound size={18} />}
          </div>

          <div className="navbar-user-info">
            <strong>{user?.name || "Student"}</strong>
            <span>Student Account</span>
          </div>

        </div>

        <button
          className="navbar-logout"
          onClick={onLogout}
          title="Logout"
        >
          <LogOut size={17} />
          <span>Logout</span>
        </button>

      </div>

    </header>
  );
}
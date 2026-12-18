
import { useState } from "react";
import { Outlet } from "react-router-dom";

import Header from "./Header";
import Footer from "./Footer";
import Sidebar from "./Sidebar";

function MainLayout({ role = null, showFooter = true }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  const isDashboard = ["admin", "provider", "customer"].includes(role);

  const dashboardTitles = {
    admin: "Administration",
    provider: "Provider Workspace",
    customer: "Customer Workspace"
  };

  if (isDashboard) {
    return (
      <div className="dashboard-layout">
        <Sidebar
          role={role}
          collapsed={collapsed}
          onToggle={() => setCollapsed(!collapsed)}
          mobileOpen={mobileOpen}
          onClose={() => setMobileOpen(false)}
        />

        <div
          className={`dashboard-main ${
            collapsed ? "dashboard-main-expanded" : ""
          }`}
        >
          <header className="dashboard-topbar">
            <button
              type="button"
              className="dashboard-menu-button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
            >
              <span />
              <span />
              <span />
            </button>

            <div className="dashboard-topbar-title">
              {dashboardTitles[role]}
            </div>

            <div className="dashboard-topbar-status">
              <span className="dashboard-status-dot" />
              <span>System Online</span>
            </div>
          </header>

          <main className="dashboard-content">
            <Outlet />
          </main>

          {showFooter && <Footer />}
        </div>
      </div>
    );
  }

  return (
    <div className="public-layout">
      <Header />

      <main className="public-main">
        <Outlet />
      </main>

      {showFooter && <Footer />}
    </div>
  );
}

export default MainLayout;

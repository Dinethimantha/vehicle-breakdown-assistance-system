
import { NavLink, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  UserCheck,
  CalendarCheck,
  Wallet,
  Bell,
  Settings,
  LogOut,
  X,
  Wrench,
  ClipboardList,
  UserRound,
  ChevronLeft,
  ChevronRight,
  PlusCircle
} from "lucide-react";

import Logo from "../common/Logo";

const adminMenu = [
  {
    title: "OVERVIEW",
    items: [
      { label: "Dashboard", path: "/admin/dashboard", icon: LayoutDashboard }
    ]
  },
  {
    title: "MANAGEMENT",
    items: [
      { label: "Pending Providers", path: "/admin/providers/pending", icon: UserCheck },
      { label: "All Providers", path: "/admin/providers", icon: Users },
      { label: "Bookings", path: "/admin/bookings", icon: CalendarCheck },
      { label: "Commissions", path: "/admin/commissions", icon: Wallet }
    ]
  },
  {
    title: "SYSTEM",
    items: [
      { label: "Notifications", path: "/admin/notifications", icon: Bell },
      { label: "Settings", path: "/admin/settings", icon: Settings }
    ]
  }
];

const providerMenu = [
  {
    title: "OVERVIEW",
    items: [
      { label: "Dashboard", path: "/provider/dashboard", icon: LayoutDashboard }
    ]
  },
  {
    title: "BUSINESS",
    items: [
      { label: "Booking Requests", path: "/provider/requests", icon: ClipboardList },
      { label: "My Services", path: "/provider/services", icon: Wrench },
      { label: "My Profile", path: "/provider/profile", icon: UserRound }
    ]
  },
  {
    title: "SYSTEM",
    items: [
      { label: "Notifications", path: "/provider/notifications", icon: Bell },
      { label: "Settings", path: "/provider/settings", icon: Settings }
    ]
  }
];

const customerMenu = [
  {
    title: "OVERVIEW",
    items: [
      { label: "Dashboard", path: "/customer/dashboard", icon: LayoutDashboard }
    ]
  },
  {
    title: "MY SERVICES",
    items: [
      { label: "Request Assistance", path: "/book-assistance", icon: PlusCircle },
      { label: "My Bookings", path: "/customer/bookings", icon: CalendarCheck }
    ]
  },
  {
    title: "ACCOUNT",
    items: [
      { label: "Notifications", path: "/customer/notifications", icon: Bell },
      { label: "My Profile", path: "/customer/profile", icon: UserRound },
      { label: "Settings", path: "/customer/settings", icon: Settings }
    ]
  }
];

function Sidebar({
  role = "admin",
  collapsed = false,
  onToggle,
  mobileOpen = false,
  onClose
}) {
  const navigate = useNavigate();

  const menus = {
    admin: adminMenu,
    provider: providerMenu,
    customer: customerMenu
  };

  const menu = menus[role] || adminMenu;

  const roleLabels = {
    admin: "ADMIN PANEL",
    provider: "PROVIDER PANEL",
    customer: "CUSTOMER PANEL"
  };

  const handleLogout = () => {
    localStorage.removeItem("vehicleAssistToken");
    localStorage.removeItem("vehicleAssistUser");

    navigate("/login");
  };

  return (
    <>
      {mobileOpen && (
        <div
          className="sidebar-overlay"
          onClick={onClose}
        />
      )}

      <aside
        className={`dashboard-sidebar ${
          collapsed ? "sidebar-collapsed" : ""
        } ${mobileOpen ? "sidebar-mobile-open" : ""}`}
      >
        <div className="sidebar-header">
          <Logo collapsed={collapsed} light />

          <button
            type="button"
            className="sidebar-close-button"
            onClick={onClose}
            aria-label="Close sidebar"
          >
            <X size={21} />
          </button>
        </div>

        <div className="sidebar-role">
          {!collapsed && (
            <>
              <span className="sidebar-role-dot" />
              {roleLabels[role] || "DASHBOARD"}
            </>
          )}
        </div>

        <nav className="sidebar-navigation">
          {menu.map((section) => (
            <div className="sidebar-menu-section" key={section.title}>
              {!collapsed && (
                <p className="sidebar-section-title">
                  {section.title}
                </p>
              )}

              {section.items.map((item) => {
                const Icon = item.icon;

                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    end
                    onClick={onClose}
                    className={({ isActive }) =>
                      `sidebar-link ${isActive ? "active" : ""}`
                    }
                    title={collapsed ? item.label : undefined}
                  >
                    <Icon size={19} strokeWidth={1.9} />
                    {!collapsed && <span>{item.label}</span>}
                  </NavLink>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <button
            type="button"
            className="sidebar-logout"
            onClick={handleLogout}
            title={collapsed ? "Logout" : undefined}
          >
            <LogOut size={19} />
            {!collapsed && <span>Logout</span>}
          </button>

          <button
            type="button"
            className="sidebar-collapse-button"
            onClick={onToggle}
            aria-label="Toggle sidebar"
          >
            {collapsed ? (
              <ChevronRight size={19} />
            ) : (
              <ChevronLeft size={19} />
            )}

            {!collapsed && <span>Collapse Sidebar</span>}
          </button>
        </div>
      </aside>
    </>
  );
}

export default Sidebar;

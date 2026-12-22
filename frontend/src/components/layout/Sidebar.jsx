
import { useEffect, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import Swal from "sweetalert2";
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
    PlusCircle,
    Star,
    Navigation,
    MessageCircle
} from "lucide-react";

import api from "../../services/api";
import Logo from "../common/Logo";
import "./Sidebar.css";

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
            { label: "All Customers", path: "/admin/customers", icon: UserRound },
            { label: "Bookings", path: "/admin/bookings", icon: CalendarCheck },
            { label: "Reviews", path: "/admin/reviews", icon: Star },
            { label: "Commissions", path: "/admin/commissions", icon: Wallet },
            { label: "Chat Support", path: "/admin/chats", icon: MessageCircle, isChat: true }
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
            { label: "Live Tracking", path: "/provider/tracking", icon: Navigation },
            { label: "My Services", path: "/provider/services", icon: Wrench },
            { label: "My Profile", path: "/provider/profile", icon: UserRound },
            { label: "Reviews", path: "/provider/reviews", icon: Star },
            { label: "Commission & Payments", path: "/provider/commissions", icon: Wallet },
            { label: "Chat with Admin", path: "/provider/chat", icon: MessageCircle, isChat: true }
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
            { label: "Request Assistance", path: "/customer/quick-assistance", icon: PlusCircle },
            { label: "My Bookings", path: "/customer/bookings", icon: CalendarCheck },
            { label: "Chat Support", path: "/customer/chat", icon: MessageCircle, isChat: true }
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
    const [unreadCount, setUnreadCount] = useState(0);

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

    useEffect(() => {
        let isMounted = true;

        const fetchUnreadCount = async () => {
            try {
                if (role === "admin") {
                    const response = await api.get(
                        "/chat/admin/conversations?limit=100"
                    );

                    const conversations = response.data.conversations || [];

                    const totalUnread = conversations.reduce(
                        (total, conversation) =>
                            total + (Number(conversation.unreadByAdmin) || 0),
                        0
                    );

                    if (isMounted) {
                        setUnreadCount(totalUnread);
                    }
                } else if (role === "provider" || role === "customer") {
                    const response = await api.get("/chat/my-conversation");

                    const count =
                        Number(
                            response.data.conversation?.unreadByParticipant
                        ) || 0;

                    if (isMounted) {
                        setUnreadCount(count);
                    }
                }
            } catch (error) {
                if (isMounted) {
                    setUnreadCount(0);
                }
            }
        };

        fetchUnreadCount();

        const interval = setInterval(fetchUnreadCount, 15000);

        return () => {
            isMounted = false;
            clearInterval(interval);
        };
    }, [role]);

    const handleLogout = async () => {
        const result = await Swal.fire({
            title: "Are you sure?",
            text: "Do you really want to logout from your account?",
            icon: "question",
            showCancelButton: true,
            confirmButtonText: "Yes, Logout",
            cancelButtonText: "Stay Logged In",
            reverseButtons: true,
            confirmButtonColor: "#e74c3c",
            cancelButtonColor: "#64748b"
        });

        if (result.isConfirmed) {
            localStorage.removeItem("vehicleAssistToken");
            localStorage.removeItem("vehicleAssistUser");

            await Swal.fire({
                title: "Logged Out!",
                text: "You have successfully logged out.",
                icon: "success",
                timer: 1200,
                showConfirmButton: false
            });

            navigate("/login");
        }
    };

    return (
        <>
            {mobileOpen && (
                <div
                    className="sidebar-overlay va-sidebar-overlay"
                    onClick={onClose}
                />
            )}

            <aside
                className={`dashboard-sidebar va-dashboard-sidebar ${
                    collapsed ? "sidebar-collapsed" : ""
                } ${mobileOpen ? "sidebar-mobile-open" : ""}`}
            >
                <div className="sidebar-header va-sidebar-header">
                    <Logo collapsed={collapsed} light />

                    <button
                        type="button"
                        className="sidebar-close-button va-sidebar-close"
                        onClick={onClose}
                        aria-label="Close sidebar"
                    >
                        <X size={21} />
                    </button>
                </div>

                <div className="sidebar-role va-sidebar-role">
                    {!collapsed && (
                        <>
                            <span className="sidebar-role-dot va-sidebar-role-dot" />
                            {roleLabels[role] || "DASHBOARD"}
                        </>
                    )}
                </div>

                <nav className="sidebar-navigation va-sidebar-navigation">
                    {menu.map((section) => (
                        <div className="sidebar-menu-section" key={section.title}>
                            {!collapsed && (
                                <p className="sidebar-section-title">
                                    {section.title}
                                </p>
                            )}

                            {section.items.map((item) => {
                                const Icon = item.icon;
                                const showUnreadBadge =
                                    item.isChat && unreadCount > 0;

                                return (
                                    <NavLink
                                        key={item.path}
                                        to={item.path}
                                        end
                                        onClick={onClose}
                                        className={({ isActive }) =>
                                            `sidebar-link va-sidebar-link ${
                                                isActive ? "active" : ""
                                            }`
                                        }
                                        title={
                                            collapsed
                                                ? `${item.label}${
                                                      showUnreadBadge
                                                          ? ` (${unreadCount} unread)`
                                                          : ""
                                                  }`
                                                : undefined
                                        }
                                    >
                                        <Icon size={19} strokeWidth={1.9} />

                                        {!collapsed && (
                                            <span>{item.label}</span>
                                        )}

                                        {showUnreadBadge && (
                                            <span className="va-sidebar-unread-badge">
                                                {unreadCount > 99
                                                    ? "99+"
                                                    : unreadCount}
                                            </span>
                                        )}
                                    </NavLink>
                                );
                            })}
                        </div>
                    ))}
                </nav>

                <div className="sidebar-bottom va-sidebar-bottom">
                    <button
                        type="button"
                        className="sidebar-logout va-sidebar-logout"
                        onClick={handleLogout}
                        title={collapsed ? "Logout" : undefined}
                    >
                        <LogOut size={19} />
                        {!collapsed && <span>Logout</span>}
                    </button>

                    <button
                        type="button"
                        className="sidebar-collapse-button va-sidebar-collapse"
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

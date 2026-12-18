
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
    Users,
    UserCheck,
    Clock3,
    Wallet,
    ArrowUpRight,
    RefreshCw,
    ShieldCheck,
    ClipboardList,
    Bell,
    Settings,
    CheckCircle2,
    AlertCircle
} from "lucide-react";

import api from "../../services/api";
import "./AdminDashboard.css";

function AdminDashboard() {
    const [stats, setStats] = useState({
        totalProviders: 0,
        pendingProviders: 0,
        completedBookings: 0,
        totalCommission: 0
    });

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const fetchDashboardData = async () => {
        setLoading(true);
        setError("");

        try {
            const results = await Promise.allSettled([
                api.get("/admin/providers"),
                api.get("/admin/providers/pending"),
                api.get("/commissions/summary")
            ]);

            const [providersResult, pendingResult, commissionResult] = results;

            if (providersResult.status === "fulfilled") {
                const data = providersResult.value.data;
                const providers = data.providers || [];

                setStats((previous) => ({
                    ...previous,
                    totalProviders: data.count ?? providers.length
                }));
            }

            if (pendingResult.status === "fulfilled") {
                const data = pendingResult.value.data;
                const providers = data.providers || data.pendingProviders || [];

                setStats((previous) => ({
                    ...previous,
                    pendingProviders: data.count ?? providers.length
                }));
            }

            if (commissionResult.status === "fulfilled") {
                const data = commissionResult.value.data;
                const summary = data.summary || data;

                setStats((previous) => ({
                    ...previous,
                    completedBookings: summary.totalBookings || 0,
                    totalCommission: summary.totalCommission || 0
                }));
            }

            if (results.every((result) => result.status === "rejected")) {
                setError("Unable to load dashboard information. Please try again.");
            }
        } catch {
            setError("Unable to load dashboard information. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchDashboardData();
    }, []);

    const formatCurrency = (amount) => {
        return new Intl.NumberFormat("en-LK", {
            style: "currency",
            currency: "LKR",
            maximumFractionDigits: 2
        }).format(amount);
    };

    const statCards = [
        {
            title: "Approved Providers",
            value: stats.totalProviders,
            description: "Active and verified providers",
            icon: Users,
            color: "green"
        },
        {
            title: "Pending Approvals",
            value: stats.pendingProviders,
            description: "Providers waiting for review",
            icon: Clock3,
            color: "orange"
        },
        {
            title: "Completed Bookings",
            value: stats.completedBookings,
            description: "Bookings with commission records",
            icon: ClipboardList,
            color: "purple"
        },
        {
            title: "Total Commission",
            value: formatCurrency(stats.totalCommission),
            description: "Commission generated from bookings",
            icon: Wallet,
            color: "teal"
        }
    ];

    const quickActions = [
        {
            title: "Review Provider Applications",
            description: "Check and approve new service provider registrations.",
            icon: UserCheck,
            link: "/admin/providers/pending",
            color: "orange"
        },
        {
            title: "Manage Service Providers",
            description: "View approved providers and manage their accounts.",
            icon: Users,
            link: "/admin/providers",
            color: "green"
        },
        {
            title: "Commission Management",
            description: "Review booking commissions and payment records.",
            icon: Wallet,
            link: "/admin/commissions",
            color: "purple"
        },
        {
            title: "Notifications",
            description: "View important system updates and notifications.",
            icon: Bell,
            link: "/admin/notifications",
            color: "teal"
        }
    ];

    return (
        <div className="admin-dashboard-page">
            <div className="admin-dashboard-heading">
                <div>
                    <span className="admin-dashboard-eyebrow">
                        ADMINISTRATION OVERVIEW
                    </span>

                    <h1>Dashboard</h1>

                    <p>
                        Monitor your roadside assistance platform and manage
                        service provider activities.
                    </p>
                </div>

                <button
                    type="button"
                    className="admin-refresh-button"
                    onClick={fetchDashboardData}
                    disabled={loading}
                >
                    <RefreshCw
                        size={17}
                        className={loading ? "admin-refresh-spinning" : ""}
                    />
                    <span>{loading ? "Refreshing..." : "Refresh Data"}</span>
                </button>
            </div>

            {error && (
                <div className="admin-dashboard-error" role="alert">
                    <AlertCircle size={19} />
                    <span>{error}</span>
                    <button type="button" onClick={fetchDashboardData}>
                        Retry
                    </button>
                </div>
            )}

            <div className="admin-welcome-banner">
                <div className="admin-welcome-content">
                    <div className="admin-welcome-icon">
                        <ShieldCheck size={25} />
                    </div>

                    <div>
                        <span>VEHICLEASSIST ADMIN PANEL</span>
                        <h2>Welcome to your workspace</h2>
                        <p>
                            Keep track of providers, bookings and platform
                            commissions from one place.
                        </p>
                    </div>
                </div>

                <div className="admin-welcome-decoration">
                    <ShieldCheck size={125} strokeWidth={1} />
                </div>

                <div className="admin-welcome-status">
                    <span />
                    System Online
                </div>
            </div>

            <div className="admin-section-heading">
                <div>
                    <h2>Platform Overview</h2>
                    <p>Current system statistics</p>
                </div>

                <span className="admin-live-label">
                    <span />
                    Live Data
                </span>
            </div>

            <div className="admin-stats-grid">
                {statCards.map((card) => {
                    const Icon = card.icon;

                    return (
                        <div
                            className={`admin-stat-card admin-stat-${card.color}`}
                            key={card.title}
                        >
                            <div className="admin-stat-top">
                                <div className="admin-stat-icon">
                                    <Icon size={22} />
                                </div>

                                <span className="admin-stat-indicator">
                                    <CheckCircle2 size={14} />
                                    Overview
                                </span>
                            </div>

                            <span className="admin-stat-title">
                                {card.title}
                            </span>

                            <strong className="admin-stat-value">
                                {loading ? "..." : card.value}
                            </strong>

                            <span className="admin-stat-description">
                                {card.description}
                            </span>
                        </div>
                    );
                })}
            </div>

            <div className="admin-section-heading admin-actions-heading">
                <div>
                    <h2>Quick Actions</h2>
                    <p>Access important administration functions</p>
                </div>
            </div>

            <div className="admin-quick-actions">
                {quickActions.map((action) => {
                    const Icon = action.icon;

                    return (
                        <Link
                            to={action.link}
                            className="admin-action-card"
                            key={action.title}
                        >
                            <div className={`admin-action-icon admin-action-${action.color}`}>
                                <Icon size={23} />
                            </div>

                            <div className="admin-action-content">
                                <h3>{action.title}</h3>
                                <p>{action.description}</p>
                            </div>

                            <ArrowUpRight
                                size={19}
                                className="admin-action-arrow"
                            />
                        </Link>
                    );
                })}
            </div>

            <div className="admin-dashboard-footer-note">
                <div>
                    <ShieldCheck size={19} />
                </div>

                <p>
                    <strong>Platform Administration</strong>
                    Manage provider verification, monitor platform activity
                    and maintain service quality.
                </p>

                <Link to="/admin/settings">
                    Settings <Settings size={15} />
                </Link>
            </div>
        </div>
    );
}

export default AdminDashboard;

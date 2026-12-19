
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

import {
    Activity,
    Bell,
    CalendarCheck,
    CheckCircle2,
    Clock3,
    MapPin,
    RefreshCw,
    Star,
    TrendingUp,
    Wrench,
    XCircle,
    ShieldCheck,
    ShieldAlert,
    AlertCircle
} from "lucide-react";

import api from "../../services/api";
import "./ProviderDashboard.css";

function ProviderDashboard() {
    const { user } = useAuth();

    const [profile, setProfile] = useState(null);
    const [bookings, setBookings] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const accountStatus = user?.accountStatus || "pending";
    const verificationStatus = user?.verificationStatus || "not_submitted";

    const isProviderApproved =
        accountStatus === "approved" &&
        verificationStatus === "verified" &&
        user?.isVerified === true;

    const fetchDashboardData = useCallback(async () => {
        if (!isProviderApproved) {
            setLoading(false);
            return;
        }

        try {
            setLoading(true);
            setError("");

            const results = await Promise.allSettled([
                api.get("/providers/profile"),
                api.get("/bookings/provider/requests"),
                api.get("/notifications/unread-count")
            ]);

            const [profileResult, bookingsResult, notificationsResult] = results;

            if (profileResult.status === "fulfilled") {
                const data = profileResult.value.data;
                setProfile(
                    data.provider ||
                    data.profile ||
                    data.serviceProvider ||
                    null
                );
            } else {
                setProfile(null);
            }

            if (bookingsResult.status === "fulfilled") {
                const data = bookingsResult.value.data;
                setBookings(data.bookings || []);
            } else {
                setBookings([]);
            }

            if (notificationsResult.status === "fulfilled") {
                const data = notificationsResult.value.data;
                setUnreadCount(data.unreadCount || 0);
            } else {
                setUnreadCount(0);
            }

            if (results.every((result) => result.status === "rejected")) {
                setError("Unable to load dashboard data. Please try again.");
            }
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Something went wrong while loading the dashboard."
            );
        } finally {
            setLoading(false);
        }
    }, [isProviderApproved]);

    useEffect(() => {
        fetchDashboardData();
    }, [fetchDashboardData]);

    const pendingBookings = bookings.filter(
        (booking) => booking.status === "pending"
    );

    const acceptedBookings = bookings.filter(
        (booking) => booking.status === "accepted"
    );

    const completedBookings = bookings.filter(
        (booking) => booking.status === "completed"
    );

    const getCustomerName = (booking) => {
        return booking.customer?.name || "Unknown Customer";
    };

    const getVehicleDetails = (booking) => {
        const type = booking.vehicle?.type || "Vehicle";
        const registration = booking.vehicle?.registrationNumber || "";

        return `${type.replaceAll("_", " ")} ${registration}`.trim();
    };

    const getStatusClass = (status) => {
        const statusClasses = {
            pending: "provider-status-pending",
            accepted: "provider-status-accepted",
            on_the_way: "provider-status-progress",
            in_progress: "provider-status-progress",
            completed: "provider-status-completed",
            cancelled: "provider-status-cancelled",
            rejected: "provider-status-cancelled"
        };

        return statusClasses[status] || "provider-status-default";
    };

    const formatStatus = (status) => {
        return (status || "Unknown")
            .replaceAll("_", " ")
            .replace(/\b\w/g, (letter) => letter.toUpperCase());
    };

    const formatDate = (date) => {
        if (!date) return "Date unavailable";

        return new Date(date).toLocaleDateString("en-LK", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        });
    };

    const providerName =
        profile?.businessName ||
        user?.name ||
        "Service Provider";

    const isAvailable = profile?.isAvailable === true;

    const renderAccountStatus = () => {
        let statusConfig;

        if (verificationStatus === "rejected") {
            statusConfig = {
                icon: <ShieldAlert size={42} />,
                title: "Identity Verification Rejected",
                message:
                    user?.verificationRejectionReason ||
                    "Your submitted identity documents were rejected. Please review your verification details and submit corrected documents.",
                detail:
                    "You must resubmit your identity documents before accessing provider services.",
                color: "#c0392b",
                background: "#fff3f2",
                border: "#f3d0cc",
                button: "Review & Resubmit Documents",
                link: "/provider/verification"
            };
        } else if (verificationStatus === "pending") {
            statusConfig = {
                icon: <Clock3 size={42} />,
                title: "Identity Verification Pending",
                message:
                    "Your identity documents have been submitted successfully. Our administration team is currently reviewing your documents.",
                detail:
                    "You will be able to access provider services once your identity verification is completed and your account is approved.",
                color: "#a66b00",
                background: "#fff9eb",
                border: "#f1dfb9",
                button: "View Verification Status",
                link: "/provider/verification"
            };
        } else if (verificationStatus === "not_submitted") {
            statusConfig = {
                icon: <AlertCircle size={42} />,
                title: "Identity Verification Required",
                message:
                    "Your identity verification has not been submitted yet.",
                detail:
                    "Please check your verification status or contact the administrator for assistance.",
                color: "#52677d",
                background: "#f3f7fb",
                border: "#dce5ee",
                button: "View Verification Details",
                link: "/provider/verification"
            };
        } else if (accountStatus === "pending") {
            statusConfig = {
                icon: <Clock3 size={42} />,
                title: "Account Approval Pending",
                message:
                    "Your identity documents have been verified successfully. However, your provider account is still waiting for administrator approval.",
                detail:
                    "Our administration team will review your provider account. You will be able to access provider services after approval.",
                color: "#a66b00",
                background: "#fff9eb",
                border: "#f1dfb9",
                button: "View Verification Status",
                link: "/provider/verification"
            };
        } else {
            statusConfig = {
                icon: <ShieldCheck size={42} />,
                title: "Provider Account Not Available",
                message:
                    "Your provider account is currently not available for operational activities.",
                detail:
                    "Please contact the administrator for more information.",
                color: "#52677d",
                background: "#f3f7fb",
                border: "#dce5ee",
                button: "View Verification Status",
                link: "/provider/verification"
            };
        }

        return (
            <div
                style={{
                    minHeight: "65vh",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    padding: "30px 15px"
                }}
            >
                <div
                    style={{
                        width: "100%",
                        maxWidth: "650px",
                        background: "#ffffff",
                        border: "1px solid #e8edf2",
                        borderRadius: "18px",
                        padding: "40px 30px",
                        textAlign: "center",
                        boxShadow: "0 8px 30px rgba(20,43,70,0.06)"
                    }}
                >
                    <div
                        style={{
                            width: "82px",
                            height: "82px",
                            borderRadius: "22px",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            margin: "0 auto 22px",
                            color: statusConfig.color,
                            background: statusConfig.background
                        }}
                    >
                        {statusConfig.icon}
                    </div>

                    <span
                        style={{
                            display: "inline-block",
                            color: statusConfig.color,
                            background: statusConfig.background,
                            padding: "7px 14px",
                            borderRadius: "30px",
                            fontSize: "11px",
                            fontWeight: "800",
                            textTransform: "uppercase",
                            letterSpacing: "0.8px",
                            marginBottom: "15px"
                        }}
                    >
                        {verificationStatus === "rejected"
                            ? "Verification Rejected"
                            : verificationStatus === "pending"
                                ? "Under Review"
                                : accountStatus === "pending"
                                    ? "Awaiting Approval"
                                    : "Account Status"}
                    </span>

                    <h2
                        style={{
                            color: "#142b46",
                            fontSize: "25px",
                            fontWeight: "800",
                            margin: "0 0 13px"
                        }}
                    >
                        {statusConfig.title}
                    </h2>

                    <p
                        style={{
                            color: "#64748b",
                            fontSize: "14px",
                            lineHeight: "1.8",
                            margin: "0 0 15px"
                        }}
                    >
                        Hello {user?.name || "Provider"}, {statusConfig.message}
                    </p>

                    <div
                        style={{
                            background: statusConfig.background,
                            border: `1px solid ${statusConfig.border}`,
                            borderRadius: "10px",
                            padding: "15px",
                            margin: "20px 0 25px"
                        }}
                    >
                        <p
                            style={{
                                color: "#58677a",
                                fontSize: "13px",
                                lineHeight: "1.7",
                                margin: 0
                            }}
                        >
                            {statusConfig.detail}
                        </p>
                    </div>

                    <Link
                        to={statusConfig.link}
                        style={{
                            display: "inline-flex",
                            alignItems: "center",
                            justifyContent: "center",
                            gap: "9px",
                            padding: "13px 22px",
                            background: "#16a085",
                            color: "#ffffff",
                            borderRadius: "9px",
                            textDecoration: "none",
                            fontSize: "13px",
                            fontWeight: "750"
                        }}
                    >
                        <ShieldCheck size={18} />
                        {statusConfig.button}
                    </Link>

                    <p
                        style={{
                            color: "#9aa5b1",
                            fontSize: "11px",
                            margin: "22px 0 0"
                        }}
                    >
                        Your account status will be updated after the
                        administrator completes the review.
                    </p>
                </div>
            </div>
        );
    };

    if (loading) {
        return (
            <div className="provider-dashboard-loading">
                <div className="provider-loading-spinner"></div>
                <p>Loading your dashboard...</p>
            </div>
        );
    }

    if (!isProviderApproved) {
        return renderAccountStatus();
    }

    return (
        <div className="provider-dashboard">
            <div className="provider-dashboard-heading">
                <div>
                    <span className="provider-eyebrow">PROVIDER WORKSPACE</span>
                    <h1>Welcome back, {providerName}</h1>
                    <p>Here is an overview of your service activities.</p>
                </div>

                <button
                    type="button"
                    className="provider-refresh-button"
                    onClick={fetchDashboardData}
                >
                    <RefreshCw size={17} />
                    Refresh
                </button>
            </div>

            {error && (
                <div className="provider-dashboard-error">
                    <XCircle size={18} />
                    <span>{error}</span>
                </div>
            )}

            <div className="provider-welcome-card">
                <div className="provider-welcome-content">
                    <div className="provider-welcome-icon">
                        <Wrench size={25} />
                    </div>

                    <div>
                        <span>YOUR BUSINESS STATUS</span>
                        <h2>{profile?.businessName || "Complete Your Business Profile"}</h2>
                        <p>
                            {profile?.address || "Add your business address to complete your profile."}
                        </p>
                    </div>
                </div>

                <div className={`provider-availability ${isAvailable ? "available" : "unavailable"}`}>
                    <span className="provider-availability-dot"></span>
                    {isAvailable ? "Available for Requests" : "Currently Unavailable"}
                </div>
            </div>

            {!profile?.profileCompleted && (
                <div className="provider-profile-warning">
                    <Activity size={20} />
                    <div>
                        <strong>Complete your service provider profile</strong>
                        <p>
                            Add your business information and service location to manage your services.
                        </p>
                    </div>
                    <Link to="/provider/services">Complete Profile</Link>
                </div>
            )}

            <div className="provider-dashboard-stats">
                <div className="provider-stat-card">
                    <div className="provider-stat-icon stat-purple">
                        <CalendarCheck size={22} />
                    </div>
                    <div>
                        <span>Total Requests</span>
                        <h3>{bookings.length}</h3>
                        <small>All assigned requests</small>
                    </div>
                </div>

                <div className="provider-stat-card">
                    <div className="provider-stat-icon stat-orange">
                        <Clock3 size={22} />
                    </div>
                    <div>
                        <span>Pending Requests</span>
                        <h3>{pendingBookings.length}</h3>
                        <small>Awaiting your response</small>
                    </div>
                </div>

                <div className="provider-stat-card">
                    <div className="provider-stat-icon stat-green">
                        <CheckCircle2 size={22} />
                    </div>
                    <div>
                        <span>Accepted Bookings</span>
                        <h3>{acceptedBookings.length}</h3>
                        <small>Currently accepted</small>
                    </div>
                </div>

                <div className="provider-stat-card">
                    <div className="provider-stat-icon stat-blue">
                        <TrendingUp size={22} />
                    </div>
                    <div>
                        <span>Completed Bookings</span>
                        <h3>{completedBookings.length}</h3>
                        <small>Successfully completed</small>
                    </div>
                </div>
            </div>

            <div className="provider-dashboard-content">
                <section className="provider-recent-section">
                    <div className="provider-section-heading">
                        <div>
                            <h2>Recent Booking Requests</h2>
                            <p>Keep track of your latest customer requests.</p>
                        </div>

                        <Link to="/provider/requests" className="provider-view-all">
                            View All
                        </Link>
                    </div>

                    {bookings.length === 0 ? (
                        <div className="provider-empty-state">
                            <div className="provider-empty-icon">
                                <CalendarCheck size={28} />
                            </div>
                            <h3>No Booking Requests Yet</h3>
                            <p>New customer requests will appear here.</p>
                        </div>
                    ) : (
                        <div className="provider-recent-list">
                            {bookings.slice(0, 5).map((booking) => (
                                <div className="provider-booking-item" key={booking._id}>
                                    <div className="provider-booking-icon">
                                        <Wrench size={20} />
                                    </div>

                                    <div className="provider-booking-info">
                                        <h3>{getCustomerName(booking)}</h3>
                                        <p>{getVehicleDetails(booking)}</p>
                                        <span>
                                            {booking.bookingNumber || "Booking"} ·{" "}
                                            {formatDate(booking.createdAt)}
                                        </span>
                                    </div>

                                    <div className="provider-booking-status">
                                        <span className={getStatusClass(booking.status)}>
                                            {formatStatus(booking.status)}
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </section>

                <aside className="provider-dashboard-side">
                    <div className="provider-side-card">
                        <div className="provider-side-heading">
                            <div className="provider-side-icon">
                                <Bell size={20} />
                            </div>
                            <span>Notifications</span>
                        </div>

                        <h2>{unreadCount}</h2>
                        <p>Unread notifications</p>

                        <Link to="/provider/notifications">
                            View Notifications
                        </Link>
                    </div>

                    <div className="provider-side-card provider-rating-card">
                        <div className="provider-side-heading">
                            <div className="provider-side-icon rating-icon">
                                <Star size={20} />
                            </div>
                            <span>Customer Rating</span>
                        </div>

                        <h2>
                            {Number(profile?.averageRating || 0).toFixed(1)}
                            <small> / 5</small>
                        </h2>
                        <p>
                            Based on {profile?.totalReviews || 0} customer reviews
                        </p>
                    </div>

                    <div className="provider-side-card">
                        <div className="provider-side-heading">
                            <div className="provider-side-icon location-icon">
                                <MapPin size={20} />
                            </div>
                            <span>Service Location</span>
                        </div>

                        <p className="provider-location-text">
                            {profile?.address || "Location not added yet"}
                        </p>
                    </div>
                </aside>
            </div>
        </div>
    );
}

export default ProviderDashboard;

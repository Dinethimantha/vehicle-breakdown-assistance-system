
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
    AlertCircle,
    FileCheck2,
    ClipboardCheck,
    ArrowRight,
    LockKeyhole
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
                type: "rejected",
                icon: <ShieldAlert size={34} />,
                title: "Verification Needs Attention",
                subtitle: "Your submitted documents need to be updated.",
                message:
                    user?.verificationRejectionReason ||
                    "Your submitted identity documents were rejected. Please review the verification details and submit corrected documents.",
                detail:
                    "Update your documents and resubmit them for administrator review.",
                badge: "Verification Rejected",
                button: "Review & Resubmit Documents",
                link: "/provider/verification",
                buttonIcon: <ArrowRight size={18} />
            };
        } else if (verificationStatus === "pending") {
            statusConfig = {
                type: "pending",
                icon: <Clock3 size={34} />,
                title: "Your Verification Is Under Review",
                subtitle: "Thank you for submitting your identity documents.",
                message:
                    "Your documents have been submitted successfully. Our administration team is currently reviewing your information.",
                detail:
                    "You will be able to access provider services once your identity verification is completed and your account is approved.",
                badge: "Verification Pending",
                button: "View Verification Status",
                link: "/provider/verification",
                buttonIcon: <ArrowRight size={18} />
            };
        } else if (verificationStatus === "not_submitted") {
            statusConfig = {
                type: "required",
                icon: <AlertCircle size={34} />,
                title: "Identity Verification Required",
                subtitle: "Complete your identity verification to continue.",
                message:
                    "Your identity verification has not been submitted yet.",
                detail:
                    "Please submit the required identity documents so our administration team can review your application.",
                badge: "Action Required",
                button: "Start Verification",
                link: "/provider/verification",
                buttonIcon: <ArrowRight size={18} />
            };
        } else if (accountStatus === "pending") {
            statusConfig = {
                type: "approval",
                icon: <ClipboardCheck size={34} />,
                title: "Your Account Is Awaiting Approval",
                subtitle: "Your identity verification has been completed.",
                message:
                    "Your identity documents have been verified successfully. Your provider account is now waiting for administrator approval.",
                detail:
                    "Our administration team will review your provider application. Provider services will become available once your account is approved.",
                badge: "Awaiting Approval",
                button: "View Verification Status",
                link: "/provider/verification",
                buttonIcon: <ArrowRight size={18} />
            };
        } else {
            statusConfig = {
                type: "unavailable",
                icon: <LockKeyhole size={34} />,
                title: "Provider Account Not Available",
                subtitle: "Your account is currently unavailable.",
                message:
                    "Your provider account is currently not available for operational activities.",
                detail:
                    "Please contact the administrator for more information about your account status.",
                badge: "Account Status",
                button: "View Account Details",
                link: "/provider/verification",
                buttonIcon: <ArrowRight size={18} />
            };
        }

        const isRejected = statusConfig.type === "rejected";
        const isVerified =
            verificationStatus === "verified" &&
            statusConfig.type === "approval";

        const steps = [
            {
                number: "01",
                title: "Application Submitted",
                description: "Your provider application has been received.",
                completed: true,
                active: false
            },
            {
                number: "02",
                title: "Identity Verification",
                description: isRejected
                    ? "Documents require correction and resubmission."
                    : verificationStatus === "not_submitted"
                        ? "Submit your identity documents for review."
                        : isVerified
                            ? "Your identity documents have been verified."
                            : "The administration team is reviewing your documents.",
                completed: isVerified,
                active:
                    verificationStatus === "pending" ||
                    verificationStatus === "not_submitted" ||
                    isRejected
            },
            {
                number: "03",
                title: "Account Approval",
                description:
                    accountStatus === "approved"
                        ? "Your provider account has been approved."
                        : "Your account will be activated after administrator approval.",
                completed: accountStatus === "approved",
                active: isVerified && accountStatus === "pending"
            }
        ];

        return (
            <div className="provider-pending-page">
                <div className="provider-pending-background-shape shape-one"></div>
                <div className="provider-pending-background-shape shape-two"></div>

                <div className="provider-pending-container">
                    <div className="provider-pending-top">
                        <div className="provider-pending-brand">
                            <div className="provider-pending-brand-icon">
                                <Wrench size={22} />
                            </div>

                            <div>
                                <strong>Provider Workspace</strong>
                                <span>Account Verification</span>
                            </div>
                        </div>

                        <span className="provider-pending-secure">
                            <ShieldCheck size={15} />
                            Secure Verification
                        </span>
                    </div>

                    <div className={`provider-pending-card ${statusConfig.type}`}>
                        <div className="provider-pending-card-top">
                            <div className="provider-pending-icon">
                                {statusConfig.icon}
                            </div>

                            <span className="provider-pending-badge">
                                <span className="provider-pending-badge-dot"></span>
                                {statusConfig.badge}
                            </span>
                        </div>

                        <div className="provider-pending-intro">
                            <span className="provider-pending-eyebrow">
                                HELLO, {user?.name || "PROVIDER"}
                            </span>

                            <h1>{statusConfig.title}</h1>

                            <h2>{statusConfig.subtitle}</h2>

                            <p>{statusConfig.message}</p>
                        </div>

                        <div className="provider-pending-notice">
                            <div className="provider-pending-notice-icon">
                                {isRejected ? (
                                    <AlertCircle size={21} />
                                ) : (
                                    <ShieldCheck size={21} />
                                )}
                            </div>

                            <p>{statusConfig.detail}</p>
                        </div>

                        <div className="provider-pending-progress">
                            <div className="provider-pending-progress-heading">
                                <div>
                                    <span>APPLICATION PROGRESS</span>
                                    <h3>Your Verification Journey</h3>
                                </div>

                                <span className="provider-pending-progress-count">
                                    {steps.filter((step) => step.completed).length}/3
                                    <small> Completed</small>
                                </span>
                            </div>

                            <div className="provider-pending-steps">
                                {steps.map((step, index) => (
                                    <div
                                        className={`provider-pending-step ${
                                            step.completed ? "completed" : ""
                                        } ${step.active ? "active" : ""}`}
                                        key={step.number}
                                    >
                                        <div className="provider-pending-step-indicator">
                                            {step.completed ? (
                                                <CheckCircle2 size={20} />
                                            ) : (
                                                step.number
                                            )}
                                        </div>

                                        <div className="provider-pending-step-content">
                                            <h4>{step.title}</h4>
                                            <p>{step.description}</p>
                                        </div>

                                        {index !== steps.length - 1 && (
                                            <div className="provider-pending-step-line"></div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className="provider-pending-actions">
                            <Link
                                to={statusConfig.link}
                                className="provider-pending-primary-button"
                            >
                                {statusConfig.buttonIcon}
                                {statusConfig.button}
                            </Link>
                        </div>

                        <div className="provider-pending-footer-note">
                            <ShieldCheck size={16} />
                            <span>
                                Your information is handled securely and reviewed
                                by our administration team.
                            </span>
                        </div>
                    </div>

                    <div className="provider-pending-bottom">
                        <span>Vehicle Assistance System</span>
                        <span>Provider Account Portal</span>
                    </div>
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
                        <h2>
                            {profile?.businessName || "Complete Your Business Profile"}
                        </h2>
                        <p>
                            {profile?.address ||
                                "Add your business address to complete your profile."}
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


import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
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
    XCircle
} from "lucide-react";

import api from "../../services/api";
import "./ProviderDashboard.css";

function ProviderDashboard() {
    const [profile, setProfile] = useState(null);
    const [bookings, setBookings] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const fetchDashboardData = useCallback(async () => {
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
                setProfile(data.provider || data.profile || data.serviceProvider || null);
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
    }, []);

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
        profile?.user?.name ||
        "Service Provider";

    const isAvailable = profile?.isAvailable === true;

    if (loading) {
        return (
            <div className="provider-dashboard-loading">
                <div className="provider-loading-spinner"></div>
                <p>Loading your dashboard...</p>
            </div>
        );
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
                    <Link to="/provider/profile">Complete Profile</Link>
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
                                        <p>
                                            {getVehicleDetails(booking)}
                                        </p>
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

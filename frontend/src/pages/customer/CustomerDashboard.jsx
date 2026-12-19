
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
    Activity,
    Bell,
    CalendarCheck,
    CheckCircle2,
    Clock3,
    MapPin,
    PlusCircle,
    RefreshCw,
    Wrench,
    XCircle,
    ArrowRight,
    CarFront
} from "lucide-react";

import api from "../../services/api";
import "./CustomerDashboard.css";

function CustomerDashboard() {
    const [bookings, setBookings] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const storedUser = (() => {
        try {
            return JSON.parse(localStorage.getItem("vehicleAssistUser") || "{}");
        } catch {
            return {};
        }
    })();

    const customerName = storedUser?.name || "Customer";

    const fetchDashboardData = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const results = await Promise.allSettled([
                api.get("/bookings/customer/history"),
                api.get("/notifications/unread-count")
            ]);

            const [bookingsResult, notificationsResult] = results;

            if (bookingsResult.status === "fulfilled") {
                const data = bookingsResult.value.data;

                setBookings(
                    data.bookings ||
                    data.history ||
                    data.results ||
                    []
                );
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
                "Something went wrong while loading your dashboard."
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

    const activeBookings = bookings.filter(
        (booking) =>
            ["accepted", "on_the_way", "in_progress"].includes(booking.status)
    );

    const completedBookings = bookings.filter(
        (booking) => booking.status === "completed"
    );

    const getVehicleDetails = (booking) => {
        const type = booking.vehicle?.type || "Vehicle";
        const registration = booking.vehicle?.registrationNumber || "";

        return `${type.replaceAll("_", " ")} ${registration}`.trim();
    };

    const getIssue = (booking) => {
        return (booking.breakdown?.issueType || "Vehicle Assistance")
            .replaceAll("_", " ")
            .replace(/\b\w/g, (letter) => letter.toUpperCase());
    };

    const getStatusClass = (status) => {
        const statusClasses = {
            pending: "customer-status-pending",
            accepted: "customer-status-accepted",
            on_the_way: "customer-status-progress",
            in_progress: "customer-status-progress",
            completed: "customer-status-completed",
            cancelled: "customer-status-cancelled",
            rejected: "customer-status-cancelled"
        };

        return statusClasses[status] || "customer-status-default";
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

    if (loading) {
        return (
            <div className="customer-dashboard-loading">
                <div className="customer-loading-spinner"></div>
                <p>Loading your dashboard...</p>
            </div>
        );
    }

    return (
        <div className="customer-dashboard">
            <div className="customer-dashboard-heading">
                <div>
                    <span className="customer-eyebrow">CUSTOMER WORKSPACE</span>
                    <h1>Welcome back, {customerName}</h1>
                    <p>Manage your vehicle assistance requests and bookings.</p>
                </div>

                <button
                    type="button"
                    className="customer-refresh-button"
                    onClick={fetchDashboardData}
                >
                    <RefreshCw size={17} />
                    Refresh
                </button>
            </div>

            {error && (
                <div className="customer-dashboard-error">
                    <XCircle size={18} />
                    <span>{error}</span>
                </div>
            )}

            <div className="customer-welcome-card">
                <div className="customer-welcome-content">
                    <div className="customer-welcome-icon">
                        <CarFront size={28} />
                    </div>

                    <div>
                        <span>YOUR VEHICLE ASSISTANCE</span>
                        <h2>Need help with your vehicle?</h2>
                        <p>
                            Get connected with nearby service providers
                            whenever you need roadside assistance.
                        </p>
                    </div>
                </div>

                <Link to="/customer/quick-assistance" className="customer-request-button">
                    <PlusCircle size={18} />
                    Request Assistance
                </Link>
            </div>

            <div className="customer-dashboard-stats">
                <div className="customer-stat-card">
                    <div className="customer-stat-icon stat-purple">
                        <CalendarCheck size={22} />
                    </div>
                    <div>
                        <span>Total Bookings</span>
                        <h3>{bookings.length}</h3>
                        <small>All your bookings</small>
                    </div>
                </div>

                <div className="customer-stat-card">
                    <div className="customer-stat-icon stat-orange">
                        <Clock3 size={22} />
                    </div>
                    <div>
                        <span>Pending</span>
                        <h3>{pendingBookings.length}</h3>
                        <small>Awaiting provider response</small>
                    </div>
                </div>

                <div className="customer-stat-card">
                    <div className="customer-stat-icon stat-green">
                        <Activity size={22} />
                    </div>
                    <div>
                        <span>Active Bookings</span>
                        <h3>{activeBookings.length}</h3>
                        <small>Currently in progress</small>
                    </div>
                </div>

                <div className="customer-stat-card">
                    <div className="customer-stat-icon stat-emerald">
                        <CheckCircle2 size={22} />
                    </div>
                    <div>
                        <span>Completed</span>
                        <h3>{completedBookings.length}</h3>
                        <small>Successfully completed</small>
                    </div>
                </div>
            </div>

            <div className="customer-dashboard-content">
                <section className="customer-recent-section">
                    <div className="customer-section-heading">
                        <div>
                            <h2>Recent Bookings</h2>
                            <p>Keep track of your latest vehicle assistance requests.</p>
                        </div>

                        <Link
                            to="/customer/bookings"
                            className="customer-view-all"
                        >
                            View All <ArrowRight size={16} />
                        </Link>
                    </div>

                    {bookings.length === 0 ? (
                        <div className="customer-empty-state">
                            <div className="customer-empty-icon">
                                <CalendarCheck size={29} />
                            </div>
                            <h3>No Bookings Yet</h3>
                            <p>
                                You haven't made any assistance requests yet.
                                Create your first booking when you need help.
                            </p>
                            <Link to="/customer/quick-assistance">
                                Request Assistance
                                <ArrowRight size={16} />
                            </Link>
                        </div>
                    ) : (
                        <div className="customer-recent-list">
                            {bookings.slice(0, 5).map((booking) => (
                                <div
                                    className="customer-booking-item"
                                    key={booking._id}
                                >
                                    <div className="customer-booking-icon">
                                        <Wrench size={20} />
                                    </div>

                                    <div className="customer-booking-info">
                                        <h3>{getIssue(booking)}</h3>
                                        <p>{getVehicleDetails(booking)}</p>
                                        <span>
                                            {booking.bookingNumber || "Booking"} ·{" "}
                                            {formatDate(booking.createdAt)}
                                        </span>
                                    </div>

                                    <div className="customer-booking-status">
                                        <span className={getStatusClass(booking.status)}>
                                            {formatStatus(booking.status)}
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </section>

                <aside className="customer-dashboard-side">
                    <div className="customer-side-card">
                        <div className="customer-side-heading">
                            <div className="customer-side-icon">
                                <Bell size={20} />
                            </div>
                            <span>Notifications</span>
                        </div>

                        <h2>{unreadCount}</h2>
                        <p>Unread notifications</p>

                        <Link to="/customer/notifications">
                            View Notifications
                            <ArrowRight size={16} />
                        </Link>
                    </div>

                    <div className="customer-side-card customer-help-card">
                        <div className="customer-side-heading">
                            <div className="customer-side-icon location-icon">
                                <MapPin size={20} />
                            </div>
                            <span>Need Roadside Help?</span>
                        </div>

                        <p>
                            Find nearby service providers and request assistance
                            for your vehicle.
                        </p>

                        <Link to="/customer/quick-assistance">
                            Get Assistance
                            <ArrowRight size={16} />
                        </Link>
                    </div>
                </aside>
            </div>
        </div>
    );
}

export default CustomerDashboard;

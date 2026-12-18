
import { useCallback, useEffect, useState } from "react";
import {
    Bell,
    Check,
    CheckCheck,
    RefreshCw,
    Clock,
    CalendarDays,
    AlertCircle,
    Inbox,
    CheckCircle2
} from "lucide-react";

import api from "../../services/api";
import "./CustomerNotifications.css";

function CustomerNotifications() {
    const [notifications, setNotifications] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [filter, setFilter] = useState("all");
    const [loading, setLoading] = useState(true);
    const [markingAll, setMarkingAll] = useState(false);
    const [markingId, setMarkingId] = useState(null);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const fetchNotifications = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const params = {
                page: 1,
                limit: 100
            };

            if (filter === "unread") {
                params.isRead = false;
            } else if (filter === "read") {
                params.isRead = true;
            }

            const [notificationResponse, countResponse] = await Promise.all([
                api.get("/notifications", { params }),
                api.get("/notifications/unread-count")
            ]);

            const notificationData = notificationResponse.data;

            setNotifications(
                notificationData.notifications ||
                notificationData.data ||
                []
            );

            setUnreadCount(
                countResponse.data.unreadCount ??
                countResponse.data.count ??
                0
            );
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to load notifications. Please try again."
            );
        } finally {
            setLoading(false);
        }
    }, [filter]);

    useEffect(() => {
        fetchNotifications();
    }, [fetchNotifications]);

    const handleMarkAsRead = async (notificationId) => {
        try {
            setMarkingId(notificationId);
            setError("");
            setSuccess("");

            const response = await api.patch(
                `/notifications/${notificationId}/read`
            );

            setSuccess(
                response.data.message ||
                "Notification marked as read."
            );

            await fetchNotifications();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to update notification."
            );
        } finally {
            setMarkingId(null);
        }
    };

    const handleMarkAllAsRead = async () => {
        if (unreadCount === 0) return;

        try {
            setMarkingAll(true);
            setError("");
            setSuccess("");

            const response = await api.patch("/notifications/read-all");

            setSuccess(
                response.data.message ||
                "All notifications marked as read."
            );

            await fetchNotifications();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to mark all notifications as read."
            );
        } finally {
            setMarkingAll(false);
        }
    };

    const formatDate = (date) => {
        if (!date) return "Date unavailable";

        const parsedDate = new Date(date);

        if (Number.isNaN(parsedDate.getTime())) {
            return "Date unavailable";
        }

        return parsedDate.toLocaleString("en-LK", {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        });
    };

    const getNotificationIcon = (type) => {
        const icons = {
            booking_request: <Bell size={20} />,
            booking_accepted: <CheckCircle2 size={20} />,
            booking_rejected: <AlertCircle size={20} />,
            booking_completed: <CheckCircle2 size={20} />,
            booking_cancelled: <AlertCircle size={20} />,
            booking_update: <CalendarDays size={20} />,
            general: <Bell size={20} />
        };

        return icons[type] || <Bell size={20} />;
    };

    const getNotificationLabel = (type) => {
        const labels = {
            booking_request: "Booking Request",
            booking_accepted: "Booking Accepted",
            booking_rejected: "Booking Rejected",
            booking_completed: "Booking Completed",
            booking_cancelled: "Booking Cancelled",
            booking_update: "Booking Update",
            general: "General"
        };

        return labels[type] || "Notification";
    };

    return (
        <div className="customer-notifications-page">
            <div className="customer-notifications-heading">
                <div>
                    <span className="customer-notifications-eyebrow">
                        CUSTOMER WORKSPACE
                    </span>

                    <h1>Notifications</h1>

                    <p>
                        Stay updated with your bookings and service requests.
                    </p>
                </div>

                <button
                    type="button"
                    className="customer-notifications-refresh"
                    onClick={fetchNotifications}
                    disabled={loading}
                >
                    <RefreshCw
                        size={17}
                        className={
                            loading
                                ? "customer-notifications-spinning"
                                : ""
                        }
                    />
                    Refresh
                </button>
            </div>

            <div className="customer-notifications-summary">
                <div className="customer-notifications-summary-icon">
                    <Bell size={24} />
                </div>

                <div className="customer-notifications-summary-info">
                    <span>Unread Notifications</span>
                    <strong>{unreadCount}</strong>
                </div>

                <div className="customer-notifications-summary-description">
                    {unreadCount > 0
                        ? "You have notifications that need your attention."
                        : "You are all caught up."}
                </div>
            </div>

            {error && (
                <div className="customer-notifications-alert notifications-alert-error">
                    <AlertCircle size={19} />
                    <span>{error}</span>

                    <button
                        type="button"
                        onClick={() => setError("")}
                    >
                        ×
                    </button>
                </div>
            )}

            {success && (
                <div className="customer-notifications-alert notifications-alert-success">
                    <CheckCircle2 size={19} />
                    <span>{success}</span>

                    <button
                        type="button"
                        onClick={() => setSuccess("")}
                    >
                        ×
                    </button>
                </div>
            )}

            <section className="customer-notifications-section">
                <div className="customer-notifications-toolbar">
                    <div className="customer-notifications-filters">
                        <button
                            type="button"
                            className={filter === "all" ? "active" : ""}
                            onClick={() => setFilter("all")}
                        >
                            All
                        </button>

                        <button
                            type="button"
                            className={filter === "unread" ? "active" : ""}
                            onClick={() => setFilter("unread")}
                        >
                            Unread

                            {unreadCount > 0 && (
                                <span>{unreadCount}</span>
                            )}
                        </button>

                        <button
                            type="button"
                            className={filter === "read" ? "active" : ""}
                            onClick={() => setFilter("read")}
                        >
                            Read
                        </button>
                    </div>

                    <button
                        type="button"
                        className="customer-notifications-read-all"
                        onClick={handleMarkAllAsRead}
                        disabled={markingAll || unreadCount === 0}
                    >
                        <CheckCheck size={17} />

                        {markingAll
                            ? "Updating..."
                            : "Mark All as Read"}
                    </button>
                </div>

                {loading ? (
                    <div className="customer-notifications-loading">
                        <div className="customer-notifications-spinner"></div>
                        <p>Loading notifications...</p>
                    </div>
                ) : notifications.length === 0 ? (
                    <div className="customer-notifications-empty">
                        <div className="customer-notifications-empty-icon">
                            <Inbox size={34} />
                        </div>

                        <h3>No Notifications Found</h3>

                        <p>
                            {filter === "unread"
                                ? "You do not have any unread notifications."
                                : filter === "read"
                                    ? "You do not have any read notifications."
                                    : "Your notifications will appear here when you receive booking updates."}
                        </p>
                    </div>
                ) : (
                    <div className="customer-notifications-list">
                        {notifications.map((notification) => (
                            <article
                                key={notification._id}
                                className={`customer-notification-card ${
                                    notification.isRead
                                        ? "is-read"
                                        : "is-unread"
                                }`}
                            >
                                <div className="customer-notification-icon">
                                    {getNotificationIcon(notification.type)}
                                </div>

                                <div className="customer-notification-content">
                                    <div className="customer-notification-title-row">
                                        <h3>{notification.title}</h3>

                                        {!notification.isRead && (
                                            <span className="customer-notification-unread-dot">
                                                New
                                            </span>
                                        )}
                                    </div>

                                    <p>{notification.message}</p>

                                    <div className="customer-notification-meta">
                                        <span>
                                            {getNotificationIcon(notification.type)}
                                            {getNotificationLabel(notification.type)}
                                        </span>

                                        <span>
                                            <Clock size={14} />
                                            {formatDate(notification.createdAt)}
                                        </span>
                                    </div>

                                    {notification.relatedBooking?.bookingNumber && (
                                        <div className="customer-notification-related">
                                            Booking:{" "}
                                            <strong>
                                                {notification.relatedBooking.bookingNumber}
                                            </strong>

                                            {notification.relatedBooking.status && (
                                                <span>
                                                    {notification.relatedBooking.status
                                                        .replaceAll("_", " ")
                                                        .toUpperCase()}
                                                </span>
                                            )}
                                        </div>
                                    )}
                                </div>

                                {!notification.isRead && (
                                    <button
                                        type="button"
                                        className="customer-notification-mark-read"
                                        onClick={() =>
                                            handleMarkAsRead(notification._id)
                                        }
                                        disabled={markingId === notification._id}
                                    >
                                        <Check size={17} />

                                        {markingId === notification._id
                                            ? "Updating..."
                                            : "Mark as Read"}
                                    </button>
                                )}

                                {notification.isRead && (
                                    <span className="customer-notification-read-label">
                                        <CheckCircle2 size={16} />
                                        Read
                                    </span>
                                )}
                            </article>
                        ))}
                    </div>
                )}
            </section>
        </div>
    );
}

export default CustomerNotifications;


import { useEffect, useState } from "react";
import {
    Bell,
    Check,
    CheckCheck,
    Clock,
    RefreshCw,
    AlertCircle,
    CalendarDays,
    Info
} from "lucide-react";

import api from "../../services/api";
import "./AdminNotifications.css";

function AdminNotifications() {
    const [notifications, setNotifications] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [activeFilter, setActiveFilter] = useState("all");
    const [loading, setLoading] = useState(true);
    const [updatingId, setUpdatingId] = useState(null);
    const [markingAll, setMarkingAll] = useState(false);
    const [error, setError] = useState("");

    const fetchNotifications = async () => {
        try {
            setLoading(true);
            setError("");

            const params = {
                page: 1,
                limit: 100
            };

            if (activeFilter === "unread") {
                params.isRead = false;
            } else if (activeFilter === "read") {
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
                countResponse.data.unreadCount || 0
            );
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Failed to load notifications. Please try again."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchNotifications();
    }, [activeFilter]);

    const handleMarkAsRead = async (notificationId) => {
        try {
            setUpdatingId(notificationId);
            setError("");

            await api.patch(`/notifications/${notificationId}/read`);

            await fetchNotifications();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Failed to mark notification as read."
            );
        } finally {
            setUpdatingId(null);
        }
    };

    const handleMarkAllAsRead = async () => {
        if (unreadCount === 0) return;

        try {
            setMarkingAll(true);
            setError("");

            await api.patch("/notifications/read-all");

            await fetchNotifications();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Failed to mark all notifications as read."
            );
        } finally {
            setMarkingAll(false);
        }
    };

    const formatDate = (date) => {
        if (!date) return "Date unavailable";

        return new Date(date).toLocaleString("en-LK", {
            dateStyle: "medium",
            timeStyle: "short"
        });
    };

    const getNotificationIcon = (type) => {
        switch (type) {
            case "provider_registration":
                return <Info size={20} />;

            case "booking_request":
            case "booking_accepted":
            case "booking_rejected":
            case "booking_completed":
                return <Bell size={20} />;

            case "booking_on_the_way":
            case "booking_in_progress":
                return <Clock size={20} />;

            case "commission_created":
                return <CheckCheck size={20} />;

            default:
                return <Info size={20} />;
        }
    };

    return (
        <div className="admin-notifications-page">
            <div className="notifications-page-header">
                <div>
                    <span className="notifications-eyebrow">
                        SYSTEM UPDATES
                    </span>

                    <h1>Notifications</h1>

                    <p>
                        Stay updated with provider registrations,
                        bookings and system activities.
                    </p>
                </div>

                <button
                    type="button"
                    className="notifications-refresh-button"
                    onClick={fetchNotifications}
                    disabled={loading}
                >
                    <RefreshCw
                        size={17}
                        className={loading ? "refresh-spinning" : ""}
                    />
                    Refresh
                </button>
            </div>

            <div className="notifications-overview">
                <div className="notification-overview-card">
                    <div className="notification-overview-icon">
                        <Bell size={22} />
                    </div>

                    <div>
                        <span>Unread Notifications</span>
                        <h2>{unreadCount}</h2>
                    </div>
                </div>

                <div className="notification-overview-card">
                    <div className="notification-overview-icon total-icon">
                        <CheckCheck size={22} />
                    </div>

                    <div>
                        <span>Displayed Notifications</span>
                        <h2>{notifications.length}</h2>
                    </div>
                </div>
            </div>

            <div className="notifications-content-card">
                <div className="notifications-toolbar">
                    <div className="notifications-filter-group">
                        <button
                            type="button"
                            className={activeFilter === "all" ? "active" : ""}
                            onClick={() => setActiveFilter("all")}
                        >
                            All
                        </button>

                        <button
                            type="button"
                            className={activeFilter === "unread" ? "active" : ""}
                            onClick={() => setActiveFilter("unread")}
                        >
                            Unread

                            {unreadCount > 0 && (
                                <span className="filter-count">
                                    {unreadCount}
                                </span>
                            )}
                        </button>

                        <button
                            type="button"
                            className={activeFilter === "read" ? "active" : ""}
                            onClick={() => setActiveFilter("read")}
                        >
                            Read
                        </button>
                    </div>

                    <button
                        type="button"
                        className="mark-all-read-button"
                        onClick={handleMarkAllAsRead}
                        disabled={unreadCount === 0 || markingAll}
                    >
                        <CheckCheck size={17} />
                        {markingAll ? "Updating..." : "Mark all as read"}
                    </button>
                </div>

                {error && (
                    <div className="notifications-error">
                        <AlertCircle size={18} />
                        {error}
                    </div>
                )}

                {loading ? (
                    <div className="notifications-loading">
                        <div className="notifications-spinner" />
                        <p>Loading notifications...</p>
                    </div>
                ) : notifications.length === 0 ? (
                    <div className="notifications-empty">
                        <div className="notifications-empty-icon">
                            <Bell size={30} />
                        </div>

                        <h3>No notifications found</h3>

                        <p>
                            {activeFilter === "unread"
                                ? "You are all caught up. There are no unread notifications."
                                : activeFilter === "read"
                                    ? "There are no read notifications."
                                    : "You don't have any notifications yet."}
                        </p>
                    </div>
                ) : (
                    <div className="notifications-list">
                        {notifications.map((notification) => (
                            <div
                                className={`notification-item ${
                                    !notification.isRead
                                        ? "notification-unread"
                                        : ""
                                }`}
                                key={notification._id}
                            >
                                <div className="notification-item-icon">
                                    {getNotificationIcon(notification.type)}
                                </div>

                                <div className="notification-item-content">
                                    <div className="notification-item-heading">
                                        <h3>{notification.title}</h3>

                                        {!notification.isRead && (
                                            <span className="notification-unread-badge">
                                                Unread
                                            </span>
                                        )}
                                    </div>

                                    <p>{notification.message}</p>

                                    <div className="notification-item-date">
                                        <CalendarDays size={14} />
                                        {formatDate(notification.createdAt)}
                                    </div>

                                    {notification.relatedBooking && (
                                        <div className="notification-related">
                                            Booking:{" "}
                                            {notification.relatedBooking.bookingNumber ||
                                                "Related booking"}
                                        </div>
                                    )}

                                    {notification.relatedCommission && (
                                        <div className="notification-related">
                                            Commission:{" "}
                                            Rs.{" "}
                                            {Number(
                                                notification.relatedCommission.commissionAmount || 0
                                            ).toLocaleString("en-LK")}
                                        </div>
                                    )}
                                </div>

                                <div className="notification-item-action">
                                    {notification.isRead ? (
                                        <span className="notification-read-label">
                                            <Check size={15} />
                                            Read
                                        </span>
                                    ) : (
                                        <button
                                            type="button"
                                            className="notification-read-button"
                                            onClick={() =>
                                                handleMarkAsRead(notification._id)
                                            }
                                            disabled={
                                                updatingId === notification._id
                                            }
                                        >
                                            <Check size={16} />

                                            {updatingId === notification._id
                                                ? "Updating..."
                                                : "Mark as read"}
                                        </button>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}

export default AdminNotifications;

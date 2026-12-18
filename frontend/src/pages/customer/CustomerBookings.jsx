
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
    ArrowRight,
    CalendarDays,
    CarFront,
    CheckCircle2,
    Clock3,
    Filter,
    MapPin,
    RefreshCw,
    Search,
    Wrench,
    XCircle,
    ClipboardList
} from "lucide-react";

import api from "../../services/api";
import "./CustomerBookings.css";

function CustomerBookings() {
    const [bookings, setBookings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [activeFilter, setActiveFilter] = useState("all");
    const [searchTerm, setSearchTerm] = useState("");

    const fetchBookings = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const response = await api.get("/bookings/customer/history");
            const data = response.data;

            setBookings(
                data.bookings ||
                data.history ||
                data.results ||
                []
            );
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to load your bookings. Please try again."
            );
            setBookings([]);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchBookings();
    }, [fetchBookings]);

    const filters = [
        { value: "all", label: "All Bookings" },
        { value: "pending", label: "Pending" },
        { value: "accepted", label: "Accepted" },
        { value: "on_the_way", label: "On The Way" },
        { value: "in_progress", label: "In Progress" },
        { value: "completed", label: "Completed" },
        { value: "cancelled", label: "Cancelled" },
        { value: "rejected", label: "Rejected" }
    ];

    const getStatusClass = (status) => {
        const classes = {
            pending: "customer-bookings-status-pending",
            accepted: "customer-bookings-status-accepted",
            on_the_way: "customer-bookings-status-progress",
            in_progress: "customer-bookings-status-progress",
            completed: "customer-bookings-status-completed",
            cancelled: "customer-bookings-status-cancelled",
            rejected: "customer-bookings-status-cancelled"
        };

        return classes[status] || "customer-bookings-status-default";
    };

    const formatStatus = (status) => {
        return (status || "Unknown")
            .replaceAll("_", " ")
            .replace(/\b\w/g, (letter) => letter.toUpperCase());
    };

    const formatDate = (date) => {
        if (!date) return "Date unavailable";

        const parsedDate = new Date(date);

        if (Number.isNaN(parsedDate.getTime())) {
            return "Date unavailable";
        }

        return parsedDate.toLocaleDateString("en-LK", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        });
    };

    const formatTime = (date) => {
        if (!date) return "";

        const parsedDate = new Date(date);

        if (Number.isNaN(parsedDate.getTime())) {
            return "";
        }

        return parsedDate.toLocaleTimeString("en-LK", {
            hour: "2-digit",
            minute: "2-digit"
        });
    };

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

    const getLocation = (booking) => {
        return (
            booking.location?.address ||
            booking.breakdown?.location?.address ||
            booking.address ||
            "Location information unavailable"
        );
    };

    const filteredBookings = useMemo(() => {
        return bookings.filter((booking) => {
            const matchesStatus =
                activeFilter === "all" ||
                booking.status === activeFilter;

            const search = searchTerm.trim().toLowerCase();

            const searchableText = [
                booking.bookingNumber,
                booking.vehicle?.type,
                booking.vehicle?.registrationNumber,
                booking.breakdown?.issueType,
                booking.status,
                getLocation(booking)
            ]
                .filter(Boolean)
                .join(" ")
                .toLowerCase();

            return matchesStatus && searchableText.includes(search);
        });
    }, [bookings, activeFilter, searchTerm]);

    const getFilterCount = (filter) => {
        if (filter === "all") return bookings.length;

        return bookings.filter(
            (booking) => booking.status === filter
        ).length;
    };

    const getStatusIcon = (status) => {
        if (status === "completed") return <CheckCircle2 size={15} />;
        if (["cancelled", "rejected"].includes(status)) {
            return <XCircle size={15} />;
        }
        if (status === "pending") return <Clock3 size={15} />;

        return <Wrench size={15} />;
    };

    if (loading) {
        return (
            <div className="customer-bookings-loading">
                <div className="customer-bookings-spinner"></div>
                <p>Loading your bookings...</p>
            </div>
        );
    }

    return (
        <div className="customer-bookings-page">
            <div className="customer-bookings-heading">
                <div>
                    <span className="customer-bookings-eyebrow">
                        CUSTOMER WORKSPACE
                    </span>
                    <h1>My Bookings</h1>
                    <p>
                        View and manage all your vehicle assistance bookings.
                    </p>
                </div>

                <button
                    type="button"
                    className="customer-bookings-refresh"
                    onClick={fetchBookings}
                >
                    <RefreshCw size={17} />
                    Refresh
                </button>
            </div>

            {error && (
                <div className="customer-bookings-error">
                    <XCircle size={18} />
                    <span>{error}</span>
                    <button type="button" onClick={fetchBookings}>
                        Try Again
                    </button>
                </div>
            )}

            <div className="customer-bookings-overview">
                <div className="customer-bookings-overview-icon">
                    <ClipboardList size={25} />
                </div>

                <div>
                    <span>TOTAL BOOKINGS</span>
                    <h2>{bookings.length}</h2>
                    <p>Your complete assistance booking history</p>
                </div>

                <Link
                    to="/book-assistance"
                    className="customer-bookings-new-button"
                >
                    <Wrench size={17} />
                    New Request
                </Link>
            </div>

            <section className="customer-bookings-section">
                <div className="customer-bookings-section-heading">
                    <div>
                        <h2>Booking History</h2>
                        <p>
                            Browse your requests and check their current status.
                        </p>
                    </div>

                    <span className="customer-bookings-result-count">
                        {filteredBookings.length}{" "}
                        {filteredBookings.length === 1 ? "Booking" : "Bookings"}
                    </span>
                </div>

                <div className="customer-bookings-toolbar">
                    <div className="customer-bookings-search">
                        <Search size={18} />
                        <input
                            type="text"
                            placeholder="Search booking number, vehicle or issue..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>

                    <div className="customer-bookings-filter-label">
                        <Filter size={16} />
                        Filter by status
                    </div>
                </div>

                <div className="customer-bookings-filters">
                    {filters.map((filter) => (
                        <button
                            key={filter.value}
                            type="button"
                            className={
                                activeFilter === filter.value
                                    ? "active"
                                    : ""
                            }
                            onClick={() => setActiveFilter(filter.value)}
                        >
                            {filter.label}
                            <span>{getFilterCount(filter.value)}</span>
                        </button>
                    ))}
                </div>

                {filteredBookings.length === 0 ? (
                    <div className="customer-bookings-empty">
                        <div className="customer-bookings-empty-icon">
                            <CalendarDays size={30} />
                        </div>

                        <h3>
                            {bookings.length === 0
                                ? "No Bookings Yet"
                                : "No Matching Bookings"}
                        </h3>

                        <p>
                            {bookings.length === 0
                                ? "You haven't made any vehicle assistance bookings yet. Create a request whenever you need help."
                                : "No bookings match your current search or selected status. Try changing your filters."}
                        </p>

                        {bookings.length === 0 ? (
                            <Link to="/book-assistance">
                                Request Assistance
                                <ArrowRight size={16} />
                            </Link>
                        ) : (
                            <button
                                type="button"
                                onClick={() => {
                                    setActiveFilter("all");
                                    setSearchTerm("");
                                }}
                            >
                                Clear Filters
                            </button>
                        )}
                    </div>
                ) : (
                    <div className="customer-bookings-list">
                        {filteredBookings.map((booking) => (
                            <article
                                className="customer-bookings-card"
                                key={booking._id}
                            >
                                <div className="customer-bookings-card-top">
                                    <div className="customer-bookings-card-title">
                                        <div className="customer-bookings-vehicle-icon">
                                            <CarFront size={22} />
                                        </div>

                                        <div>
                                            <h3>{getIssue(booking)}</h3>
                                            <span>
                                                {booking.bookingNumber || "Booking"}
                                            </span>
                                        </div>
                                    </div>

                                    <span
                                        className={`customer-bookings-status ${getStatusClass(
                                            booking.status
                                        )}`}
                                    >
                                        {getStatusIcon(booking.status)}
                                        {formatStatus(booking.status)}
                                    </span>
                                </div>

                                <div className="customer-bookings-details">
                                    <div>
                                        <CarFront size={16} />
                                        <span>{getVehicleDetails(booking)}</span>
                                    </div>

                                    <div>
                                        <CalendarDays size={16} />
                                        <span>
                                            {formatDate(booking.createdAt)}
                                            {formatTime(booking.createdAt) &&
                                                ` · ${formatTime(booking.createdAt)}`}
                                        </span>
                                    </div>

                                    <div>
                                        <MapPin size={16} />
                                        <span>{getLocation(booking)}</span>
                                    </div>
                                </div>

                                <div className="customer-bookings-card-footer">
                                    <span>
                                        Booking ID: {booking._id || "Unavailable"}
                                    </span>

                                    <span className="customer-bookings-status-text">
                                        {formatStatus(booking.status)}
                                    </span>
                                </div>
                            </article>
                        ))}
                    </div>
                )}
            </section>

            <div className="customer-bookings-bottom-help">
                <div>
                    <h3>Need roadside assistance?</h3>
                    <p>
                        Create a new request and connect with nearby service providers.
                    </p>
                </div>

                <Link to="/book-assistance">
                    Get Assistance
                    <ArrowRight size={16} />
                </Link>
            </div>
        </div>
    );
}

export default CustomerBookings;

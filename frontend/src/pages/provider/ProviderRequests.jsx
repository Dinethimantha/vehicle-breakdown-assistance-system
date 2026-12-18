
import { useCallback, useEffect, useState } from "react";
import {
    CalendarDays,
    CarFront,
    Check,
    CheckCircle2,
    Clock3,
    MapPin,
    Phone,
    RefreshCw,
    Search,
    UserRound,
    Wrench,
    X,
    XCircle
} from "lucide-react";

import api from "../../services/api";
import "./ProviderRequests.css";

function ProviderRequests() {
    const [bookings, setBookings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [processingId, setProcessingId] = useState(null);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [searchTerm, setSearchTerm] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");
    const [finalCosts, setFinalCosts] = useState({});

    const fetchBookings = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const response = await api.get("/bookings/provider/requests");
            setBookings(response.data.bookings || []);
        } catch (err) {
            setError(err.response?.data?.message || "Unable to load booking requests.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchBookings();
    }, [fetchBookings]);

    const handleAccept = async (bookingId) => {
        try {
            setProcessingId(bookingId);
            setError("");
            setSuccess("");

            const response = await api.patch(
                `/bookings/provider/requests/${bookingId}/accept`
            );

            setSuccess(response.data.message || "Booking accepted successfully.");
            await fetchBookings();
        } catch (err) {
            setError(err.response?.data?.message || "Unable to accept this booking.");
        } finally {
            setProcessingId(null);
        }
    };

    const handleReject = async (bookingId) => {
        if (!window.confirm("Are you sure you want to reject this booking request?")) {
            return;
        }

        try {
            setProcessingId(bookingId);
            setError("");
            setSuccess("");

            const response = await api.patch(
                `/bookings/provider/requests/${bookingId}/reject`
            );

            setSuccess(response.data.message || "Booking rejected successfully.");
            await fetchBookings();
        } catch (err) {
            setError(err.response?.data?.message || "Unable to reject this booking.");
        } finally {
            setProcessingId(null);
        }
    };

    const handleStatusUpdate = async (booking) => {
        const nextStatus = {
            accepted: "on_the_way",
            on_the_way: "in_progress",
            in_progress: "completed"
        }[booking.status];

        if (!nextStatus) return;

        let finalCost;

        if (nextStatus === "completed") {
            finalCost = Number(finalCosts[booking._id]);

            if (!Number.isFinite(finalCost) || finalCost <= 0) {
                setError("Please enter a valid final cost greater than zero.");
                return;
            }
        }

        try {
            setProcessingId(booking._id);
            setError("");
            setSuccess("");

            const response = await api.patch(
                `/bookings/provider/requests/${booking._id}/status`,
                nextStatus === "completed"
                    ? { status: nextStatus, finalCost }
                    : { status: nextStatus }
            );

            setSuccess(response.data.message || "Booking status updated successfully.");
            await fetchBookings();
        } catch (err) {
            setError(err.response?.data?.message || "Unable to update booking status.");
        } finally {
            setProcessingId(null);
        }
    };

    const getStatusLabel = (status) => {
        const labels = {
            pending: "Pending",
            accepted: "Accepted",
            on_the_way: "On The Way",
            in_progress: "In Progress",
            completed: "Completed",
            cancelled: "Cancelled",
            rejected: "Rejected"
        };

        return labels[status] || status;
    };

    const getStatusClass = (status) => {
        const classes = {
            pending: "request-status-pending",
            accepted: "request-status-accepted",
            on_the_way: "request-status-progress",
            in_progress: "request-status-progress",
            completed: "request-status-completed",
            cancelled: "request-status-cancelled",
            rejected: "request-status-cancelled"
        };

        return classes[status] || "request-status-default";
    };

    const getIssueLabel = (issue) => {
        return (issue || "Other")
            .replaceAll("_", " ")
            .replace(/\b\w/g, (letter) => letter.toUpperCase());
    };

    const formatDate = (date) => {
        if (!date) return "Date unavailable";

        return new Date(date).toLocaleString("en-LK", {
            dateStyle: "medium",
            timeStyle: "short"
        });
    };

    const formatCurrency = (amount) => {
        if (amount === undefined || amount === null) return "Not available";

        return `Rs. ${Number(amount).toLocaleString("en-LK", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        })}`;
    };

    const filteredBookings = bookings.filter((booking) => {
        const search = searchTerm.toLowerCase();

        const matchesSearch = [
            booking.bookingNumber,
            booking.customer?.name,
            booking.customer?.phone,
            booking.vehicle?.registrationNumber,
            booking.vehicle?.type,
            booking.breakdown?.issue
        ].some((value) => String(value || "").toLowerCase().includes(search));

        const matchesStatus =
            statusFilter === "all" || booking.status === statusFilter;

        return matchesSearch && matchesStatus;
    });

    const pendingCount = bookings.filter(
        (booking) => booking.status === "pending"
    ).length;

    const activeCount = bookings.filter(
        (booking) =>
            ["accepted", "on_the_way", "in_progress"].includes(booking.status)
    ).length;

    const completedCount = bookings.filter(
        (booking) => booking.status === "completed"
    ).length;

    return (
        <div className="provider-requests-page">
            <div className="provider-requests-heading">
                <div>
                    <span className="provider-requests-eyebrow">PROVIDER WORKSPACE</span>
                    <h1>Booking Requests</h1>
                    <p>Manage customer requests and update service progress.</p>
                </div>

                <button
                    type="button"
                    className="requests-refresh-button"
                    onClick={fetchBookings}
                    disabled={loading}
                >
                    <RefreshCw size={17} />
                    Refresh
                </button>
            </div>

            {error && (
                <div className="requests-alert requests-alert-error">
                    <XCircle size={18} />
                    <span>{error}</span>
                    <button type="button" onClick={() => setError("")}>
                        <X size={16} />
                    </button>
                </div>
            )}

            {success && (
                <div className="requests-alert requests-alert-success">
                    <CheckCircle2 size={18} />
                    <span>{success}</span>
                    <button type="button" onClick={() => setSuccess("")}>
                        <X size={16} />
                    </button>
                </div>
            )}

            <div className="requests-summary-grid">
                <div className="requests-summary-card">
                    <div className="requests-summary-icon summary-orange"><Clock3 size={22} /></div>
                    <div><span>Pending Requests</span><h3>{pendingCount}</h3></div>
                </div>

                <div className="requests-summary-card">
                    <div className="requests-summary-icon summary-blue"><Wrench size={22} /></div>
                    <div><span>Active Bookings</span><h3>{activeCount}</h3></div>
                </div>

                <div className="requests-summary-card">
                    <div className="requests-summary-icon summary-green"><CheckCircle2 size={22} /></div>
                    <div><span>Completed</span><h3>{completedCount}</h3></div>
                </div>

                <div className="requests-summary-card">
                    <div className="requests-summary-icon summary-purple"><CalendarDays size={22} /></div>
                    <div><span>Total Requests</span><h3>{bookings.length}</h3></div>
                </div>
            </div>

            <div className="requests-toolbar">
                <div className="requests-search">
                    <Search size={18} />
                    <input
                        type="text"
                        placeholder="Search booking, customer, phone or vehicle..."
                        value={searchTerm}
                        onChange={(event) => setSearchTerm(event.target.value)}
                    />
                </div>

                <select
                    value={statusFilter}
                    onChange={(event) => setStatusFilter(event.target.value)}
                >
                    <option value="all">All Statuses</option>
                    <option value="pending">Pending</option>
                    <option value="accepted">Accepted</option>
                    <option value="on_the_way">On The Way</option>
                    <option value="in_progress">In Progress</option>
                    <option value="completed">Completed</option>
                    <option value="cancelled">Cancelled</option>
                    <option value="rejected">Rejected</option>
                </select>
            </div>

            {loading ? (
                <div className="requests-loading">
                    <div className="requests-spinner"></div>
                    <p>Loading booking requests...</p>
                </div>
            ) : filteredBookings.length === 0 ? (
                <div className="requests-empty">
                    <div className="requests-empty-icon"><CalendarDays size={30} /></div>
                    <h2>No Booking Requests Found</h2>
                    <p>
                        {bookings.length === 0
                            ? "New customer requests will appear here."
                            : "Try changing your search or status filter."}
                    </p>
                </div>
            ) : (
                <div className="requests-list">
                    {filteredBookings.map((booking) => {
                        const isProcessing = processingId === booking._id;

                        return (
                            <article className="request-card" key={booking._id}>
                                <div className="request-card-header">
                                    <div>
                                        <span className="request-booking-number">{booking.bookingNumber}</span>
                                        <p><CalendarDays size={14} /> {formatDate(booking.createdAt)}</p>
                                    </div>

                                    <span className={`request-status ${getStatusClass(booking.status)}`}>
                                        {getStatusLabel(booking.status)}
                                    </span>
                                </div>

                                <div className="request-card-body">
                                    <div className="request-detail-group">
                                        <div className="request-detail-title"><UserRound size={17} /> Customer Details</div>
                                        <h3>{booking.customer?.name || "Unknown Customer"}</h3>
                                        <a href={`tel:${booking.customer?.phone || ""}`}>
                                            <Phone size={14} />
                                            {booking.customer?.phone || "Phone unavailable"}
                                        </a>
                                    </div>

                                    <div className="request-detail-group">
                                        <div className="request-detail-title"><CarFront size={17} /> Vehicle Details</div>
                                        <h3>{getIssueLabel(booking.vehicle?.type)}</h3>
                                        <p>Registration: {booking.vehicle?.registrationNumber || "Not provided"}</p>
                                    </div>

                                    <div className="request-detail-group">
                                        <div className="request-detail-title"><Wrench size={17} /> Breakdown Details</div>
                                        <h3>{getIssueLabel(booking.breakdown?.issue)}</h3>
                                        <p>{booking.breakdown?.description || "No description provided."}</p>
                                    </div>

                                    <div className="request-detail-group">
                                        <div className="request-detail-title"><MapPin size={17} /> Breakdown Location</div>
                                        <p>{booking.location?.address || "Address not provided"}</p>

                                        {booking.estimatedDistance !== undefined &&
                                            booking.estimatedDistance !== null && (
                                                <span className="request-distance">
                                                    Estimated distance: {booking.estimatedDistance} km
                                                </span>
                                            )}

                                        {booking.location?.coordinates?.length === 2 && (
                                            <a
                                                className="request-map-link"
                                                href={`https://www.google.com/maps?q=${booking.location.coordinates[1]},${booking.location.coordinates[0]}`}
                                                target="_blank"
                                                rel="noreferrer"
                                            >
                                                View on Map
                                            </a>
                                        )}
                                    </div>
                                </div>

                                <div className="request-card-footer">
                                    <div className="request-estimate">
                                        <span>Estimated Cost</span>
                                        <strong>{formatCurrency(booking.estimatedCost)}</strong>
                                    </div>

                                    <div className="request-actions">
                                        {booking.status === "pending" && (
                                            <>
                                                <button
                                                    type="button"
                                                    className="request-reject-button"
                                                    onClick={() => handleReject(booking._id)}
                                                    disabled={isProcessing}
                                                >
                                                    <X size={16} /> Reject
                                                </button>

                                                <button
                                                    type="button"
                                                    className="request-accept-button"
                                                    onClick={() => handleAccept(booking._id)}
                                                    disabled={isProcessing}
                                                >
                                                    <Check size={16} /> Accept
                                                </button>
                                            </>
                                        )}

                                        {["accepted", "on_the_way", "in_progress"].includes(booking.status) && (
                                            <>
                                                {booking.status === "in_progress" && (
                                                    <input
                                                        className="request-final-cost-input"
                                                        type="number"
                                                        min="0.01"
                                                        step="0.01"
                                                        placeholder="Final cost (Rs.)"
                                                        value={finalCosts[booking._id] || ""}
                                                        onChange={(event) =>
                                                            setFinalCosts((previous) => ({
                                                                ...previous,
                                                                [booking._id]: event.target.value
                                                            }))
                                                        }
                                                    />
                                                )}

                                                <button
                                                    type="button"
                                                    className="request-progress-button"
                                                    onClick={() => handleStatusUpdate(booking)}
                                                    disabled={isProcessing}
                                                >
                                                    <CheckCircle2 size={16} />
                                                    {booking.status === "accepted"
                                                        ? "Mark On The Way"
                                                        : booking.status === "on_the_way"
                                                            ? "Mark In Progress"
                                                            : "Complete Booking"}
                                                </button>
                                            </>
                                        )}

                                        {booking.status === "completed" && (
                                            <span className="request-completed-label">
                                                <CheckCircle2 size={17} /> Service Completed
                                            </span>
                                        )}
                                    </div>
                                </div>
                            </article>
                        );
                    })}
                </div>
            )}
        </div>
    );
}

export default ProviderRequests;

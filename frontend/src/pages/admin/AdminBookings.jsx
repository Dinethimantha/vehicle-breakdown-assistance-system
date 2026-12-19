
import { useEffect, useState } from "react";
import Swal from "sweetalert2";
import {
    CalendarCheck,
    Search,
    RefreshCw,
    AlertCircle,
    MapPin,
    Phone,
    UserRound,
    CarFront,
    Clock3,
    CheckCircle2,
    Navigation,
    Wallet,
    CreditCard,
    Check
} from "lucide-react";

import api from "../../services/api";
import "./AdminBookings.css";

function AdminBookings() {
    const [bookings, setBookings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");
    const [error, setError] = useState("");
    const [confirmingPayment, setConfirmingPayment] = useState(null);

    const fetchBookings = async () => {
        setLoading(true);
        setError("");

        try {
            const response = await api.get("/admin/bookings");
            setBookings(response.data.bookings || []);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to load bookings. Please try again."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchBookings();
    }, []);

    const formatDate = (date) => {
        if (!date) return "Not available";

        return new Date(date).toLocaleString("en-LK", {
            year: "numeric",
            month: "short",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        });
    };

    const formatCurrency = (amount) => {
        if (amount === null || amount === undefined || !Number.isFinite(Number(amount))) {
            return "Not available";
        }

        return `Rs. ${Number(amount).toLocaleString("en-LK", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        })}`;
    };

    const formatStatus = (status) => {
        if (!status) return "Unknown";

        return status.replaceAll("_", " ");
    };

    const getPaymentStatusClass = (status) => {
        if (status === "paid") return "admin-payment-paid";
        if (status === "pending") return "admin-payment-pending";
        if (status === "failed") return "admin-payment-failed";
        if (status === "refunded") return "admin-payment-refunded";

        return "admin-payment-default";
    };

    const confirmPayment = async (booking) => {
        if (
            booking.status !== "completed" ||
            booking.paymentStatus !== "pending" ||
            !Number.isFinite(Number(booking.finalCost)) ||
            Number(booking.finalCost) <= 0
        ) {
            return;
        }

        const result = await Swal.fire({
            title: "Confirm Payment?",
            html: `
                <div style="text-align: left; font-size: 14px;">
                    <p>Are you sure you have received the payment for this booking?</p>
                    <p><strong>Booking:</strong> ${booking.bookingNumber || "N/A"}</p>
                    <p><strong>Final Repair Cost:</strong> ${formatCurrency(booking.finalCost)}</p>
                    <p style="color: #b45309; margin-top: 12px;">
                        Only confirm if the payment has actually been received and verified.
                    </p>
                </div>
            `,
            icon: "question",
            showCancelButton: true,
            confirmButtonText: "Yes, Confirm Payment",
            cancelButtonText: "Cancel",
            confirmButtonColor: "#16845d",
            cancelButtonColor: "#64748b",
            reverseButtons: true
        });

        if (!result.isConfirmed) return;

        setConfirmingPayment(booking._id);

        try {
            await api.patch(
                `/admin/bookings/${booking._id}/confirm-payment`
            );

            setBookings((previousBookings) =>
                previousBookings.map((item) =>
                    item._id === booking._id
                        ? {
                            ...item,
                            paymentStatus: "paid",
                            paidAt: new Date().toISOString()
                        }
                        : item
                )
            );

            await Swal.fire({
                title: "Payment Confirmed!",
                text: "The booking payment status has been updated successfully.",
                icon: "success",
                confirmButtonColor: "#16845d"
            });
        } catch (err) {
            Swal.fire({
                title: "Payment Confirmation Failed",
                text:
                    err.response?.data?.message ||
                    "Unable to confirm payment. Please try again.",
                icon: "error",
                confirmButtonColor: "#dc2626"
            });
        } finally {
            setConfirmingPayment(null);
        }
    };

    const filteredBookings = bookings.filter((booking) => {
        const searchValue = [
            booking.bookingNumber,
            booking.customer?.name,
            booking.customer?.phone,
            booking.vehicle?.registrationNumber,
            booking.vehicle?.type,
            booking.breakdown?.issue,
            booking.assignedProvider?.businessName
        ]
            .filter(Boolean)
            .join(" ")
            .toLowerCase();

        const matchesSearch = searchValue.includes(
            searchTerm.trim().toLowerCase()
        );

        const matchesStatus =
            statusFilter === "all" || booking.status === statusFilter;

        return matchesSearch && matchesStatus;
    });

    const getStatusClass = (status) => {
        const statusClasses = {
            pending: "booking-status-pending",
            accepted: "booking-status-accepted",
            on_the_way: "booking-status-progress",
            in_progress: "booking-status-progress",
            completed: "booking-status-completed",
            cancelled: "booking-status-cancelled",
            rejected: "booking-status-rejected"
        };

        return statusClasses[status] || "";
    };

    const totalBookings = bookings.length;

    const pendingBookings = bookings.filter(
        (booking) => booking.status === "pending"
    ).length;

    const completedBookings = bookings.filter(
        (booking) => booking.status === "completed"
    ).length;

    const pendingPayments = bookings.filter(
        (booking) =>
            booking.status === "completed" &&
            booking.paymentStatus === "pending"
    ).length;

    const paidPayments = bookings.filter(
        (booking) => booking.paymentStatus === "paid"
    ).length;

    return (
        <div className="admin-bookings-page">
            <div className="admin-bookings-heading">
                <div>
                    <span className="admin-bookings-eyebrow">
                        BOOKING MANAGEMENT
                    </span>
                    <h1>All Bookings</h1>
                    <p>
                        Monitor customer requests and track service progress
                        across the platform.
                    </p>
                </div>

                <button
                    type="button"
                    className="admin-bookings-refresh"
                    onClick={fetchBookings}
                    disabled={loading}
                >
                    <RefreshCw size={17} />
                    Refresh
                </button>
            </div>

            <div className="admin-bookings-stats">
                <div className="admin-booking-stat-card">
                    <div className="booking-stat-icon booking-stat-total">
                        <CalendarCheck size={22} />
                    </div>
                    <div>
                        <span>Total Bookings</span>
                        <strong>{loading ? "..." : totalBookings}</strong>
                    </div>
                </div>

                <div className="admin-booking-stat-card">
                    <div className="booking-stat-icon booking-stat-pending">
                        <Clock3 size={22} />
                    </div>
                    <div>
                        <span>Pending Bookings</span>
                        <strong>{loading ? "..." : pendingBookings}</strong>
                    </div>
                </div>

                <div className="admin-booking-stat-card">
                    <div className="booking-stat-icon booking-stat-completed">
                        <CheckCircle2 size={22} />
                    </div>
                    <div>
                        <span>Completed Bookings</span>
                        <strong>{loading ? "..." : completedBookings}</strong>
                    </div>
                </div>

                <div className="admin-booking-stat-card">
                    <div className="booking-stat-icon booking-stat-payment-pending">
                        <Wallet size={22} />
                    </div>
                    <div>
                        <span>Pending Payments</span>
                        <strong>{loading ? "..." : pendingPayments}</strong>
                    </div>
                </div>

                <div className="admin-booking-stat-card">
                    <div className="booking-stat-icon booking-stat-payment-paid">
                        <CreditCard size={22} />
                    </div>
                    <div>
                        <span>Paid Bookings</span>
                        <strong>{loading ? "..." : paidPayments}</strong>
                    </div>
                </div>
            </div>

            {error && (
                <div className="admin-bookings-error" role="alert">
                    <AlertCircle size={18} />
                    <span>{error}</span>
                    <button type="button" onClick={fetchBookings}>
                        Retry
                    </button>
                </div>
            )}

            <div className="admin-bookings-toolbar">
                <div className="admin-bookings-search">
                    <Search size={18} />
                    <input
                        type="search"
                        placeholder="Search booking number, customer, phone or vehicle..."
                        value={searchTerm}
                        onChange={(event) => setSearchTerm(event.target.value)}
                    />
                </div>

                <select
                    value={statusFilter}
                    onChange={(event) => setStatusFilter(event.target.value)}
                    aria-label="Filter bookings by status"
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

            <div className="admin-bookings-list-heading">
                <div>
                    <h2>Booking Records</h2>
                    <p>View customer, vehicle, provider and payment details.</p>
                </div>

                <span>{filteredBookings.length} Bookings</span>
            </div>

            {loading ? (
                <div className="admin-bookings-empty">
                    <RefreshCw
                        size={28}
                        className="admin-bookings-spinner"
                    />
                    <h3>Loading bookings...</h3>
                </div>
            ) : filteredBookings.length === 0 ? (
                <div className="admin-bookings-empty">
                    <CalendarCheck size={38} />
                    <h3>No Bookings Found</h3>
                    <p>There are no bookings matching your search.</p>
                </div>
            ) : (
                <div className="admin-bookings-list">
                    {filteredBookings.map((booking) => (
                        <article
                            className="admin-booking-card"
                            key={booking._id}
                        >
                            <div className="admin-booking-card-header">
                                <div>
                                    <span className="admin-booking-number-label">
                                        BOOKING NUMBER
                                    </span>
                                    <h3>{booking.bookingNumber}</h3>
                                </div>

                                <span
                                    className={`admin-booking-status ${getStatusClass(
                                        booking.status
                                    )}`}
                                >
                                    {formatStatus(booking.status)}
                                </span>
                            </div>

                            <div className="admin-booking-card-body">
                                <div className="admin-booking-info-section">
                                    <h4>
                                        <UserRound size={16} />
                                        Customer Details
                                    </h4>

                                    <p>
                                        <strong>
                                            {booking.customer?.name || "Unknown"}
                                        </strong>
                                    </p>

                                    <p>
                                        <Phone size={14} />
                                        {booking.customer?.phone || "Not available"}
                                    </p>
                                </div>

                                <div className="admin-booking-info-section">
                                    <h4>
                                        <CarFront size={16} />
                                        Vehicle Details
                                    </h4>

                                    <p>
                                        <strong>
                                            {booking.vehicle?.type?.replaceAll("_", " ") || "Unknown"}
                                        </strong>
                                    </p>

                                    <p>
                                        {booking.vehicle?.registrationNumber || "Not available"}
                                    </p>
                                </div>

                                <div className="admin-booking-info-section">
                                    <h4>
                                        <AlertCircle size={16} />
                                        Breakdown Details
                                    </h4>

                                    <p>
                                        <strong>
                                            {booking.breakdown?.issue?.replaceAll("_", " ") || "Unknown"}
                                        </strong>
                                    </p>

                                    <p>
                                        {booking.breakdown?.description || "No description"}
                                    </p>
                                </div>

                                <div className="admin-booking-info-section">
                                    <h4>
                                        <MapPin size={16} />
                                        Location
                                    </h4>

                                    <p>
                                        {booking.location?.address || "Location provided by GPS"}
                                    </p>

                                    {booking.location?.coordinates?.length === 2 && (
                                        <a
                                            href={`https://www.google.com/maps?q=${booking.location.coordinates[1]},${booking.location.coordinates[0]}`}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="admin-booking-map-link"
                                        >
                                            <Navigation size={14} />
                                            View on Map
                                        </a>
                                    )}
                                </div>

                                <div className="admin-booking-info-section">
                                    <h4>
                                        <UserRound size={16} />
                                        Assigned Provider
                                    </h4>

                                    <p>
                                        <strong>
                                            {booking.assignedProvider?.businessName ||
                                                "Not assigned"}
                                        </strong>
                                    </p>

                                    <p>
                                        {booking.assignedProvider?.contactNumber || ""}
                                    </p>
                                </div>
                            </div>

                            <div className="admin-booking-payment-section">
                                <div className="admin-booking-payment-heading">
                                    <Wallet size={18} />
                                    <h4>Payment Details</h4>
                                </div>

                                <div className="admin-booking-payment-grid">
                                    <div>
                                        <span>Estimated Cost</span>
                                        <strong>
                                            {formatCurrency(booking.estimatedCost)}
                                        </strong>
                                    </div>

                                    <div>
                                        <span>Final Repair Cost</span>
                                        <strong className="admin-final-cost">
                                            {formatCurrency(booking.finalCost)}
                                        </strong>
                                    </div>

                                    <div>
                                        <span>Payment Status</span>
                                        <strong>
                                            <span className={`admin-payment-status ${getPaymentStatusClass(booking.paymentStatus)}`}>
                                                {formatStatus(booking.paymentStatus)}
                                            </span>
                                        </strong>
                                    </div>

                                    {booking.paidAt && (
                                        <div>
                                            <span>Payment Confirmed At</span>
                                            <strong>{formatDate(booking.paidAt)}</strong>
                                        </div>
                                    )}
                                </div>

                                {booking.status === "completed" &&
                                    booking.paymentStatus === "pending" &&
                                    Number(booking.finalCost) > 0 && (
                                        <button
                                            type="button"
                                            className="admin-confirm-payment-btn"
                                            onClick={() => confirmPayment(booking)}
                                            disabled={confirmingPayment === booking._id}
                                        >
                                            {confirmingPayment === booking._id ? (
                                                <>
                                                    <RefreshCw
                                                        size={16}
                                                        className="admin-bookings-spinner"
                                                    />
                                                    Confirming...
                                                </>
                                            ) : (
                                                <>
                                                    <Check size={17} />
                                                    Confirm Payment
                                                </>
                                            )}
                                        </button>
                                    )}

                                {booking.status === "completed" &&
                                    booking.paymentStatus === "pending" &&
                                    (!booking.finalCost || Number(booking.finalCost) <= 0) && (
                                        <p className="admin-payment-warning">
                                            Final repair cost is not available. Payment cannot be confirmed.
                                        </p>
                                    )}

                                {booking.paymentStatus === "paid" && (
                                    <div className="admin-payment-confirmed-message">
                                        <CheckCircle2 size={16} />
                                        Payment successfully confirmed.
                                    </div>
                                )}
                            </div>

                            <div className="admin-booking-card-footer">
                                <span>
                                    <Clock3 size={14} />
                                    {formatDate(booking.createdAt)}
                                </span>

                                <span>
                                    Booking Status: {formatStatus(booking.status)}
                                </span>
                            </div>
                        </article>
                    ))}
                </div>
            )}
        </div>
    );
}

export default AdminBookings;

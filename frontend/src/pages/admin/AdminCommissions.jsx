
import { useEffect, useState } from "react";
import {
    Wallet,
    RefreshCw,
    Search,
    AlertCircle,
    CheckCircle2,
    Clock3,
    Banknote,
    CalendarDays,
    Building2,
    UserRound,
    Check
} from "lucide-react";

import api from "../../services/api";
import "./AdminCommissions.css";

function AdminCommissions() {
    const [commissions, setCommissions] = useState([]);
    const [summary, setSummary] = useState({
        totalBookings: 0,
        totalBookingAmount: 0,
        totalCommission: 0,
        totalProviderAmount: 0,
        pendingCommission: 0,
        paidCommission: 0,
        cancelledCommission: 0
    });

    const [loading, setLoading] = useState(true);
    const [updatingId, setUpdatingId] = useState(null);
    const [searchTerm, setSearchTerm] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");
    const [error, setError] = useState("");

    const fetchCommissions = async () => {
        setLoading(true);
        setError("");

        try {
            const [commissionResponse, summaryResponse] = await Promise.all([
                api.get("/commissions"),
                api.get("/commissions/summary")
            ]);

            setCommissions(commissionResponse.data.commissions || []);
            setSummary(
                summaryResponse.data.summary || summaryResponse.data
            );

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to load commission records."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchCommissions();
    }, []);

    const formatCurrency = (amount) => {
        return `Rs. ${Number(amount || 0).toLocaleString("en-LK", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        })}`;
    };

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

    const filteredCommissions = commissions.filter((commission) => {
        const searchValue = [
            commission.bookingNumber,
            commission.customerName,
            commission.provider?.businessName,
            commission.provider?.contactNumber
        ]
            .filter(Boolean)
            .join(" ")
            .toLowerCase();

        const matchesSearch = searchValue.includes(
            searchTerm.trim().toLowerCase()
        );

        const matchesStatus =
            statusFilter === "all" ||
            commission.paymentStatus === statusFilter;

        return matchesSearch && matchesStatus;
    });

    const handleMarkAsPaid = async (commission) => {
        const confirmed = window.confirm(
            `Mark commission for ${commission.bookingNumber} as paid?`
        );

        if (!confirmed) return;

        setUpdatingId(commission._id);
        setError("");

        try {
            await api.patch(`/commissions/${commission._id}/paid`);
            await fetchCommissions();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to update commission payment status."
            );
        } finally {
            setUpdatingId(null);
        }
    };

    const getStatusClass = (status) => {
        const classes = {
            pending: "commission-status-pending",
            paid: "commission-status-paid",
            cancelled: "commission-status-cancelled"
        };

        return classes[status] || "";
    };

    return (
        <div className="admin-commissions-page">
            <div className="admin-commissions-heading">
                <div>
                    <span className="admin-commissions-eyebrow">
                        FINANCIAL MANAGEMENT
                    </span>
                    <h1>Commission Management</h1>
                    <p>
                        Monitor platform earnings, provider payments and booking
                        commission records.
                    </p>
                </div>

                <button
                    type="button"
                    className="commission-refresh-button"
                    onClick={fetchCommissions}
                    disabled={loading}
                >
                    <RefreshCw size={17} />
                    Refresh
                </button>
            </div>

            {error && (
                <div className="commission-error" role="alert">
                    <AlertCircle size={18} />
                    <span>{error}</span>
                    <button type="button" onClick={fetchCommissions}>
                        Retry
                    </button>
                </div>
            )}

            <div className="commission-summary-grid">
                <div className="commission-summary-card">
                    <div className="commission-summary-icon total">
                        <Wallet size={22} />
                    </div>
                    <div>
                        <span>Total Commission</span>
                        <strong>
                            {loading ? "..." : formatCurrency(summary.totalCommission)}
                        </strong>
                    </div>
                </div>

                <div className="commission-summary-card">
                    <div className="commission-summary-icon pending">
                        <Clock3 size={22} />
                    </div>
                    <div>
                        <span>Pending Commission</span>
                        <strong>
                            {loading ? "..." : formatCurrency(summary.pendingCommission)}
                        </strong>
                    </div>
                </div>

                <div className="commission-summary-card">
                    <div className="commission-summary-icon paid">
                        <CheckCircle2 size={22} />
                    </div>
                    <div>
                        <span>Paid Commission</span>
                        <strong>
                            {loading ? "..." : formatCurrency(summary.paidCommission)}
                        </strong>
                    </div>
                </div>

                <div className="commission-summary-card">
                    <div className="commission-summary-icon bookings">
                        <Banknote size={22} />
                    </div>
                    <div>
                        <span>Total Booking Value</span>
                        <strong>
                            {loading ? "..." : formatCurrency(summary.totalBookingAmount)}
                        </strong>
                    </div>
                </div>
            </div>

            <div className="commission-extra-summary">
                <div>
                    <span>Bookings with Commission</span>
                    <strong>
                        {loading ? "..." : summary.totalBookings}
                    </strong>
                </div>

                <div>
                    <span>Provider Earnings</span>
                    <strong>
                        {loading ? "..." : formatCurrency(summary.totalProviderAmount)}
                    </strong>
                </div>

                <div>
                    <span>Cancelled Commission</span>
                    <strong>
                        {loading ? "..." : formatCurrency(summary.cancelledCommission)}
                    </strong>
                </div>

                <div>
                    <span>Commission Rate</span>
                    <strong>10%</strong>
                </div>
            </div>

            <div className="commission-toolbar">
                <div className="commission-search">
                    <Search size={18} />
                    <input
                        type="search"
                        placeholder="Search booking, customer or provider..."
                        value={searchTerm}
                        onChange={(event) => setSearchTerm(event.target.value)}
                    />
                </div>

                <select
                    value={statusFilter}
                    onChange={(event) => setStatusFilter(event.target.value)}
                    aria-label="Filter by payment status"
                >
                    <option value="all">All Payments</option>
                    <option value="pending">Pending</option>
                    <option value="paid">Paid</option>
                    <option value="cancelled">Cancelled</option>
                </select>
            </div>

            <div className="commission-records-heading">
                <div>
                    <h2>Commission Records</h2>
                    <p>Review commission details and update provider payments.</p>
                </div>

                <span>{filteredCommissions.length} Records</span>
            </div>

            {loading ? (
                <div className="commission-empty-state">
                    <RefreshCw size={28} className="commission-spinner" />
                    <h3>Loading commissions...</h3>
                </div>
            ) : filteredCommissions.length === 0 ? (
                <div className="commission-empty-state">
                    <Wallet size={38} />
                    <h3>No Commission Records Found</h3>
                    <p>There are no records matching your search.</p>
                </div>
            ) : (
                <div className="commission-record-list">
                    {filteredCommissions.map((commission) => (
                        <article
                            className="commission-record-card"
                            key={commission._id}
                        >
                            <div className="commission-card-header">
                                <div>
                                    <span>BOOKING NUMBER</span>
                                    <h3>{commission.bookingNumber}</h3>
                                </div>

                                <span
                                    className={`commission-status ${getStatusClass(
                                        commission.paymentStatus
                                    )}`}
                                >
                                    {commission.paymentStatus}
                                </span>
                            </div>

                            <div className="commission-card-details">
                                <div>
                                    <span>
                                        <UserRound size={15} /> Customer
                                    </span>
                                    <strong>
                                        {commission.customerName || "Not available"}
                                    </strong>
                                </div>

                                <div>
                                    <span>
                                        <Building2 size={15} /> Service Provider
                                    </span>
                                    <strong>
                                        {commission.provider?.businessName || "Not available"}
                                    </strong>
                                </div>

                                <div>
                                    <span>
                                        <CalendarDays size={15} /> Created Date
                                    </span>
                                    <strong>{formatDate(commission.createdAt)}</strong>
                                </div>
                            </div>

                            <div className="commission-amount-grid">
                                <div>
                                    <span>Booking Amount</span>
                                    <strong>
                                        {formatCurrency(commission.finalCost)}
                                    </strong>
                                </div>

                                <div>
                                    <span>
                                        Commission ({commission.commissionRate}%)
                                    </span>
                                    <strong className="commission-amount-highlight">
                                        {formatCurrency(commission.commissionAmount)}
                                    </strong>
                                </div>

                                <div>
                                    <span>Provider Amount</span>
                                    <strong>
                                        {formatCurrency(commission.providerAmount)}
                                    </strong>
                                </div>
                            </div>

                            <div className="commission-card-footer">
                                <span>
                                    {commission.paidAt
                                        ? `Paid on ${formatDate(commission.paidAt)}`
                                        : "Payment not completed"}
                                </span>

                                {commission.paymentStatus === "pending" && (
                                    <button
                                        type="button"
                                        className="commission-paid-button"
                                        onClick={() => handleMarkAsPaid(commission)}
                                        disabled={updatingId === commission._id}
                                    >
                                        {updatingId === commission._id ? (
                                            <RefreshCw
                                                size={16}
                                                className="commission-spinner"
                                            />
                                        ) : (
                                            <Check size={16} />
                                        )}
                                        Mark as Paid
                                    </button>
                                )}
                            </div>
                        </article>
                    ))}
                </div>
            )}
        </div>
    );
}

export default AdminCommissions;

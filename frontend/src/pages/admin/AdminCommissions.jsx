
import { useCallback, useEffect, useMemo, useState } from "react";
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
    Check,
    Receipt,
    Eye,
    XCircle,
    Users
} from "lucide-react";
import Swal from "sweetalert2";

import api from "../../services/api";
import "./AdminCommissions.css";

function AdminCommissions() {
    const [commissions, setCommissions] = useState([]);
    const [payments, setPayments] = useState([]);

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
    const [activeTab, setActiveTab] = useState("providers");
    const [error, setError] = useState("");

    // Load all commission records using pagination.
    const fetchAllCommissions = useCallback(async () => {
        const firstResponse = await api.get("/commissions", {
            params: {
                page: 1,
                limit: 100
            }
        });

        const firstData = firstResponse.data;
        const allCommissions = [
            ...(firstData.commissions || [])
        ];

        const totalPages = firstData.pagination?.totalPages || 1;

        if (totalPages > 1) {
            const remainingPages = await Promise.all(
                Array.from(
                    { length: totalPages - 1 },
                    (_, index) =>
                        api.get("/commissions", {
                            params: {
                                page: index + 2,
                                limit: 100
                            }
                        })
                )
            );

            remainingPages.forEach((response) => {
                allCommissions.push(
                    ...(response.data.commissions || [])
                );
            });
        }

        return allCommissions;
    }, []);

    // Fetch commissions, summary and payment submissions.
    const fetchCommissions = useCallback(async () => {
        setLoading(true);
        setError("");

        try {
            const [
                allCommissions,
                summaryResponse,
                paymentResponse
            ] = await Promise.all([
                fetchAllCommissions(),
                api.get("/commissions/summary"),
                api.get("/commission-payments/admin")
            ]);

            setCommissions(allCommissions);

            setSummary(
                summaryResponse.data.summary ||
                summaryResponse.data
            );

            setPayments(
                paymentResponse.data.payments ||
                paymentResponse.data.data ||
                []
            );

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to load commission records."
            );
        } finally {
            setLoading(false);
        }
    }, [fetchAllCommissions]);

    useEffect(() => {
        fetchCommissions();
    }, [fetchCommissions]);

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

    const getProviderId = (provider) => {
        if (!provider) return "";

        return typeof provider === "object"
            ? provider._id || provider.id || ""
            : provider;
    };

    const getProviderName = (provider) => {
        if (!provider) return "Unknown Provider";

        if (typeof provider === "string") return "Provider";

        return (
            provider.businessName ||
            provider.user?.fullName ||
            provider.user?.name ||
            "Unknown Provider"
        );
    };

    const getStatusClass = (status) => {
        const classes = {
            pending: "commission-status-pending",
            paid: "commission-status-paid",
            approved: "commission-status-paid",
            rejected: "commission-status-cancelled",
            cancelled: "commission-status-cancelled"
        };

        return classes[status] || "";
    };

    // Calculate provider commission balances.
    const providerBalances = useMemo(() => {
        const providerMap = new Map();

        commissions.forEach((commission) => {
            if (commission.paymentStatus === "cancelled") return;

            const providerId = getProviderId(commission.provider);

            if (!providerId) return;

            if (!providerMap.has(providerId)) {
                providerMap.set(providerId, {
                    id: providerId,
                    name: getProviderName(commission.provider),
                    totalCommission: 0,
                    oldPaidAmount: 0,
                    approvedPaymentAmount: 0,
                    pendingAmount: 0
                });
            }

            const provider = providerMap.get(providerId);

            const commissionAmount = Number(
                commission.commissionAmount || 0
            );

            provider.totalCommission += commissionAmount;

            // Include existing Mark as Paid records.
            if (commission.paymentStatus === "paid") {
                provider.oldPaidAmount += commissionAmount;
            }
        });

        // Include provider receipt submissions.
        payments.forEach((payment) => {
            const providerId = getProviderId(payment.provider);

            if (!providerId) return;

            if (!providerMap.has(providerId)) {
                providerMap.set(providerId, {
                    id: providerId,
                    name: getProviderName(payment.provider),
                    totalCommission: 0,
                    oldPaidAmount: 0,
                    approvedPaymentAmount: 0,
                    pendingAmount: 0
                });
            }

            const provider = providerMap.get(providerId);

            if (payment.paymentStatus === "approved") {
                provider.approvedPaymentAmount += Number(
                    payment.amount || 0
                );
            }

            if (payment.paymentStatus === "pending") {
                provider.pendingAmount += Number(
                    payment.amount || 0
                );
            }
        });

        return Array.from(providerMap.values())
            .map((provider) => {
                const paidAmount =
                    provider.oldPaidAmount +
                    provider.approvedPaymentAmount;

                const dueAmount = Math.max(
                    0,
                    provider.totalCommission - paidAmount
                );

                return {
                    ...provider,
                    paidAmount,
                    dueAmount,
                    availableAmount: Math.max(
                        0,
                        dueAmount - provider.pendingAmount
                    )
                };
            })
            .sort((a, b) => b.dueAmount - a.dueAmount);

    }, [commissions, payments]);

    // Calculate overall financial summary.
    const calculatedSummary = useMemo(() => {
        const totalCommission = providerBalances.reduce(
            (sum, provider) => sum + provider.totalCommission,
            0
        );

        const paidCommission = providerBalances.reduce(
            (sum, provider) => sum + provider.paidAmount,
            0
        );

        const pendingCommission = commissions
            .filter((item) => item.paymentStatus === "pending")
            .reduce(
                (sum, item) =>
                    sum + Number(item.commissionAmount || 0),
                0
            );

        const pendingPaymentAmount = payments
            .filter((item) => item.paymentStatus === "pending")
            .reduce(
                (sum, item) => sum + Number(item.amount || 0),
                0
            );

        return {
            totalCommission,
            paidCommission,
            pendingCommission,
            dueCommission: Math.max(
                0,
                totalCommission - paidCommission
            ),
            pendingPaymentAmount,
            totalProviders: providerBalances.length,
            pendingPaymentCount: payments.filter(
                (item) => item.paymentStatus === "pending"
            ).length
        };
    }, [providerBalances, commissions, payments]);

    // Filter booking commission records.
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

    // Filter payment submissions.
    const filteredPayments = payments.filter((payment) => {
        const searchValue = [
            getProviderName(payment.provider),
            payment.bankReference,
            payment.provider?.user?.email
        ]
            .filter(Boolean)
            .join(" ")
            .toLowerCase();

        const matchesSearch = searchValue.includes(
            searchTerm.trim().toLowerCase()
        );

        const matchesStatus =
            statusFilter === "all" ||
            payment.paymentStatus === statusFilter;

        return matchesSearch && matchesStatus;
    });

    // Filter providers.
    const filteredProviders = providerBalances.filter((provider) =>
        provider.name.toLowerCase().includes(
            searchTerm.trim().toLowerCase()
        )
    );

    // Mark an individual commission as paid.
    const handleMarkAsPaid = async (commission) => {
        const result = await Swal.fire({
            title: "Mark Commission as Paid?",
            text: `Mark commission for ${commission.bookingNumber} as paid?`,
            icon: "question",
            showCancelButton: true,
            confirmButtonText: "Yes, Mark as Paid",
            cancelButtonText: "Cancel",
            confirmButtonColor: "#119b68"
        });

        if (!result.isConfirmed) return;

        setUpdatingId(commission._id);
        setError("");

        try {
            await api.patch(`/commissions/${commission._id}/paid`);

            await fetchCommissions();

            Swal.fire({
                icon: "success",
                title: "Updated",
                text: "Commission has been marked as paid.",
                confirmButtonColor: "#119b68"
            });

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to update commission payment status."
            );
        } finally {
            setUpdatingId(null);
        }
    };

    // Approve or reject provider receipt submissions.
    const handleReviewPayment = async (payment, action) => {
        const isApproved = action === "approved";

        const result = await Swal.fire({
            title: isApproved ? "Approve Payment?" : "Reject Payment?",
            text: isApproved
                ? `Approve ${formatCurrency(payment.amount)} from ${getProviderName(payment.provider)}?`
                : `Reject this payment from ${getProviderName(payment.provider)}?`,
            icon: isApproved ? "question" : "warning",
            input: "textarea",
            inputLabel: "Admin Note (Optional)",
            inputPlaceholder: "Enter a note...",
            inputAttributes: {
                maxlength: 500
            },
            showCancelButton: true,
            confirmButtonText: isApproved
                ? "Approve Payment"
                : "Reject Payment",
            cancelButtonText: "Cancel",
            confirmButtonColor: isApproved
                ? "#119b68"
                : "#dc5148"
        });

        if (!result.isConfirmed) return;

        setUpdatingId(payment._id);
        setError("");

        try {
            await api.patch(
                `/commission-payments/admin/${payment._id}/review`,
                {
                    action,
                    adminNote: result.value || ""
                }
            );

            await fetchCommissions();

            Swal.fire({
                icon: "success",
                title: isApproved
                    ? "Payment Approved"
                    : "Payment Rejected",
                text: isApproved
                    ? "Payment has been approved and the provider's paid amount has been updated."
                    : "Payment submission has been rejected.",
                confirmButtonColor: "#119b68"
            });

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to review payment."
            );
        } finally {
            setUpdatingId(null);
        }
    };

    // Open uploaded receipt.
    const handleViewReceipt = async (paymentId) => {
        try {
            const response = await api.get(
                `/commission-payments/${paymentId}/receipt`,
                {
                    responseType: "blob"
                }
            );

            const contentType =
                response.headers["content-type"] ||
                response.data.type ||
                "application/octet-stream";

            const blob = new Blob(
                [response.data],
                { type: contentType }
            );

            const fileURL = URL.createObjectURL(blob);

            const openedWindow = window.open(
                fileURL,
                "_blank"
            );

            if (!openedWindow) {
                const link = document.createElement("a");
                link.href = fileURL;
                link.target = "_blank";
                link.rel = "noopener noreferrer";
                link.click();
            }

            setTimeout(() => {
                URL.revokeObjectURL(fileURL);
            }, 60000);

        } catch (err) {
            Swal.fire({
                icon: "error",
                title: "Unable to Open Receipt",
                text:
                    err.response?.data?.message ||
                    "Could not open the payment receipt."
            });
        }
    };

    const changeTab = (tab) => {
        setActiveTab(tab);
        setSearchTerm("");
        setStatusFilter("all");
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
                        Monitor provider earnings, commission balances and
                        bank transfer payment submissions.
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

                    <button
                        type="button"
                        onClick={fetchCommissions}
                    >
                        Retry
                    </button>
                </div>
            )}

            {/* Financial Summary */}
            <div className="commission-summary-grid">

                <div className="commission-summary-card">
                    <div className="commission-summary-icon total">
                        <Wallet size={22} />
                    </div>

                    <div>
                        <span>Total Commission</span>
                        <strong>
                            {loading
                                ? "..."
                                : formatCurrency(calculatedSummary.totalCommission)}
                        </strong>
                    </div>
                </div>

                <div className="commission-summary-card">
                    <div className="commission-summary-icon pending">
                        <Clock3 size={22} />
                    </div>

                    <div>
                        <span>Pending Booking Commission</span>
                        <strong>
                            {loading
                                ? "..."
                                : formatCurrency(calculatedSummary.pendingCommission)}
                        </strong>
                    </div>
                </div>

                <div className="commission-summary-card">
                    <div className="commission-summary-icon paid">
                        <CheckCircle2 size={22} />
                    </div>

                    <div>
                        <span>Total Paid</span>
                        <strong>
                            {loading
                                ? "..."
                                : formatCurrency(calculatedSummary.paidCommission)}
                        </strong>
                    </div>
                </div>

                <div className="commission-summary-card">
                    <div className="commission-summary-icon bookings">
                        <AlertCircle size={22} />
                    </div>

                    <div>
                        <span>Outstanding Due</span>
                        <strong>
                            {loading
                                ? "..."
                                : formatCurrency(calculatedSummary.dueCommission)}
                        </strong>
                    </div>
                </div>

            </div>

            <div className="commission-extra-summary">

                <div>
                    <span>Total Providers</span>
                    <strong>
                        {loading ? "..." : calculatedSummary.totalProviders}
                    </strong>
                </div>

                <div>
                    <span>Pending Receipt Submissions</span>
                    <strong>
                        {loading ? "..." : calculatedSummary.pendingPaymentCount}
                    </strong>
                </div>

                <div>
                    <span>Pending Receipt Amount</span>
                    <strong>
                        {loading
                            ? "..."
                            : formatCurrency(calculatedSummary.pendingPaymentAmount)}
                    </strong>
                </div>

                <div>
                    <span>Commission Rate</span>
                    <strong>10%</strong>
                </div>

            </div>

            {/* Tabs */}
            <div className="commission-tabs">

                <button
                    type="button"
                    className={activeTab === "providers" ? "active" : ""}
                    onClick={() => changeTab("providers")}
                >
                    <Users size={17} />
                    Provider Balances
                    <span>{providerBalances.length}</span>
                </button>

                <button
                    type="button"
                    className={activeTab === "payments" ? "active" : ""}
                    onClick={() => changeTab("payments")}
                >
                    <Receipt size={17} />
                    Payment Submissions
                    <span>
                        {payments.filter(
                            (payment) => payment.paymentStatus === "pending"
                        ).length}
                    </span>
                </button>

                <button
                    type="button"
                    className={activeTab === "bookings" ? "active" : ""}
                    onClick={() => changeTab("bookings")}
                >
                    <Banknote size={17} />
                    Booking Commissions
                    <span>{commissions.length}</span>
                </button>

            </div>

            {/* Search and Filter */}
            <div className="commission-toolbar">

                <div className="commission-search">
                    <Search size={18} />

                    <input
                        type="search"
                        placeholder="Search provider, booking or reference..."
                        value={searchTerm}
                        onChange={(event) =>
                            setSearchTerm(event.target.value)
                        }
                    />
                </div>

                {activeTab !== "providers" && (
                    <select
                        value={statusFilter}
                        onChange={(event) =>
                            setStatusFilter(event.target.value)
                        }
                        aria-label="Filter by payment status"
                    >
                        <option value="all">All Payments</option>

                        {activeTab === "payments" ? (
                            <>
                                <option value="pending">Pending</option>
                                <option value="approved">Approved</option>
                                <option value="rejected">Rejected</option>
                            </>
                        ) : (
                            <>
                                <option value="pending">Pending</option>
                                <option value="paid">Paid</option>
                                <option value="cancelled">Cancelled</option>
                            </>
                        )}
                    </select>
                )}

            </div>

            {/* Provider Balances */}
            {activeTab === "providers" && (
                <>
                    <div className="commission-records-heading">
                        <div>
                            <h2>Provider Commission Balances</h2>
                            <p>
                                Paid amount includes old marked-paid commissions
                                and newly approved receipts.
                            </p>
                        </div>

                        <span>
                            {filteredProviders.length} Providers
                        </span>
                    </div>

                    {loading ? (
                        <div className="commission-empty-state">
                            <RefreshCw
                                size={28}
                                className="commission-spinner"
                            />
                            <h3>Loading provider balances...</h3>
                        </div>
                    ) : filteredProviders.length === 0 ? (
                        <div className="commission-empty-state">
                            <Users size={38} />
                            <h3>No Provider Records Found</h3>
                            <p>
                                No provider commission records were found.
                            </p>
                        </div>
                    ) : (
                        <div className="commission-provider-list">

                            {filteredProviders.map((provider) => (
                                <article
                                    className="commission-provider-card"
                                    key={provider.id}
                                >
                                    <div className="commission-provider-header">

                                        <div className="commission-provider-name">
                                            <div className="commission-provider-icon">
                                                <Building2 size={21} />
                                            </div>

                                            <div>
                                                <span>SERVICE PROVIDER</span>
                                                <h3>{provider.name}</h3>
                                            </div>
                                        </div>

                                        <span className="commission-provider-due-badge">
                                            {provider.dueAmount > 0
                                                ? "Outstanding"
                                                : "Settled"}
                                        </span>

                                    </div>

                                    <div className="commission-provider-amounts">

                                        <div>
                                            <span>Total Commission</span>
                                            <strong>
                                                {formatCurrency(provider.totalCommission)}
                                            </strong>
                                        </div>

                                        <div>
                                            <span>Paid Amount</span>
                                            <strong className="provider-paid-amount">
                                                {formatCurrency(provider.paidAmount)}
                                            </strong>
                                        </div>

                                        <div>
                                            <span>Due Amount</span>
                                            <strong className="provider-due-amount">
                                                {formatCurrency(provider.dueAmount)}
                                            </strong>
                                        </div>

                                    </div>

                                    <div className="commission-provider-footer">

                                        <span>
                                            Pending Approval:{" "}
                                            <strong>
                                                {formatCurrency(provider.pendingAmount)}
                                            </strong>
                                        </span>

                                        <span>
                                            Available to Submit:{" "}
                                            <strong>
                                                {formatCurrency(provider.availableAmount)}
                                            </strong>
                                        </span>

                                    </div>
                                </article>
                            ))}

                        </div>
                    )}
                </>
            )}

            {/* Payment Submissions */}
            {activeTab === "payments" && (
                <>
                    <div className="commission-records-heading">
                        <div>
                            <h2>Provider Payment Submissions</h2>
                            <p>
                                Review uploaded bank receipts and approve or reject
                                provider payments.
                            </p>
                        </div>

                        <span>
                            {filteredPayments.length} Submissions
                        </span>
                    </div>

                    {loading ? (
                        <div className="commission-empty-state">
                            <RefreshCw
                                size={28}
                                className="commission-spinner"
                            />
                            <h3>Loading payment submissions...</h3>
                        </div>
                    ) : filteredPayments.length === 0 ? (
                        <div className="commission-empty-state">
                            <Receipt size={38} />
                            <h3>No Payment Submissions Found</h3>
                            <p>
                                Provider receipt uploads will appear here.
                            </p>
                        </div>
                    ) : (
                        <div className="commission-payment-list">

                            {filteredPayments.map((payment) => (
                                <article
                                    className="commission-payment-card"
                                    key={payment._id}
                                >
                                    <div className="commission-payment-header">
                                        <div>
                                            <span>PROVIDER</span>
                                            <h3>
                                                {getProviderName(payment.provider)}
                                            </h3>
                                        </div>

                                        <span
                                            className={`commission-status ${getStatusClass(
                                                payment.paymentStatus
                                            )}`}
                                        >
                                            {payment.paymentStatus}
                                        </span>
                                    </div>

                                    <div className="commission-payment-details">

                                        <div>
                                            <span>
                                                <CalendarDays size={15} />
                                                Submitted Date
                                            </span>
                                            <strong>
                                                {formatDate(payment.createdAt)}
                                            </strong>
                                        </div>

                                        <div>
                                            <span>
                                                <Receipt size={15} />
                                                Bank Reference
                                            </span>
                                            <strong>
                                                {payment.bankReference || "-"}
                                            </strong>
                                        </div>

                                        <div>
                                            <span>
                                                <Banknote size={15} />
                                                Submitted Amount
                                            </span>
                                            <strong className="provider-paid-amount">
                                                {formatCurrency(payment.amount)}
                                            </strong>
                                        </div>

                                    </div>

                                    {payment.adminNote && (
                                        <div className="commission-admin-note">
                                            <strong>Admin Note:</strong>
                                            <span>{payment.adminNote}</span>
                                        </div>
                                    )}

                                    <div className="commission-payment-footer">

                                        <button
                                            type="button"
                                            className="commission-view-receipt-button"
                                            onClick={() =>
                                                handleViewReceipt(payment._id)
                                            }
                                        >
                                            <Eye size={16} />
                                            View Receipt
                                        </button>

                                        {payment.paymentStatus === "pending" && (
                                            <div className="commission-review-actions">

                                                <button
                                                    type="button"
                                                    className="commission-approve-button"
                                                    onClick={() =>
                                                        handleReviewPayment(
                                                            payment,
                                                            "approved"
                                                        )
                                                    }
                                                    disabled={updatingId === payment._id}
                                                >
                                                    {updatingId === payment._id ? (
                                                        <RefreshCw
                                                            size={16}
                                                            className="commission-spinner"
                                                        />
                                                    ) : (
                                                        <CheckCircle2 size={16} />
                                                    )}
                                                    Approve
                                                </button>

                                                <button
                                                    type="button"
                                                    className="commission-reject-button"
                                                    onClick={() =>
                                                        handleReviewPayment(
                                                            payment,
                                                            "rejected"
                                                        )
                                                    }
                                                    disabled={updatingId === payment._id}
                                                >
                                                    <XCircle size={16} />
                                                    Reject
                                                </button>

                                            </div>
                                        )}

                                        {payment.paymentStatus !== "pending" && (
                                            <span className="commission-reviewed-label">
                                                <Check size={15} />
                                                Reviewed
                                            </span>
                                        )}

                                    </div>
                                </article>
                            ))}

                        </div>
                    )}
                </>
            )}

            {/* Booking Commissions */}
            {activeTab === "bookings" && (
                <>
                    <div className="commission-records-heading">
                        <div>
                            <h2>Booking Commission Records</h2>
                            <p>
                                Review individual booking commissions and manage
                                existing payment records.
                            </p>
                        </div>

                        <span>
                            {filteredCommissions.length} Records
                        </span>
                    </div>

                    {loading ? (
                        <div className="commission-empty-state">
                            <RefreshCw
                                size={28}
                                className="commission-spinner"
                            />
                            <h3>Loading commissions...</h3>
                        </div>
                    ) : filteredCommissions.length === 0 ? (
                        <div className="commission-empty-state">
                            <Wallet size={38} />
                            <h3>No Commission Records Found</h3>
                            <p>No records match your search.</p>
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
                                                <UserRound size={15} />
                                                Customer
                                            </span>
                                            <strong>
                                                {commission.customerName || "Not available"}
                                            </strong>
                                        </div>

                                        <div>
                                            <span>
                                                <Building2 size={15} />
                                                Service Provider
                                            </span>
                                            <strong>
                                                {getProviderName(commission.provider)}
                                            </strong>
                                        </div>

                                        <div>
                                            <span>
                                                <CalendarDays size={15} />
                                                Created Date
                                            </span>
                                            <strong>
                                                {formatDate(commission.createdAt)}
                                            </strong>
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
                                                onClick={() =>
                                                    handleMarkAsPaid(commission)
                                                }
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
                </>
            )}

        </div>
    );
}

export default AdminCommissions;

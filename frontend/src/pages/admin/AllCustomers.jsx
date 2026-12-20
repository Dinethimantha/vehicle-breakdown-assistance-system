
import { useCallback, useEffect, useMemo, useState } from "react";
import {
    Users,
    Search,
    RefreshCw,
    UserRound,
    Mail,
    Phone,
    CalendarDays,
    ClipboardList,
    CheckCircle2,
    Clock3,
    XCircle,
    AlertCircle,
    UserCheck,
    TrendingUp
} from "lucide-react";

import api from "../../services/api";
import "./AllCustomers.css";

function AllCustomers() {
    const [customers, setCustomers] = useState([]);
    const [summary, setSummary] = useState({
        totalCustomers: 0,
        activeCustomers: 0,
        inactiveCustomers: 0
    });

    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    
    const fetchCustomers = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const response = await api.get("/admin/customers");

            setCustomers(response.data.customers || []);
            setSummary(response.data.summary || {
                totalCustomers: 0,
                activeCustomers: 0,
                inactiveCustomers: 0
            });
        } catch (err) {
            console.error("Failed to fetch customers:", err);

            setError(
                err.response?.data?.message ||
                "Unable to load customers. Please try again."
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchCustomers();
    }, [fetchCustomers]);

    const filteredCustomers = useMemo(() => {
        return customers.filter((customer) => {
            const searchValue = search.toLowerCase().trim();

            const matchesSearch =
                customer.name?.toLowerCase().includes(searchValue) ||
                customer.email?.toLowerCase().includes(searchValue) ||
                customer.phone?.toLowerCase().includes(searchValue);

            const status = customer.accountStatus || "pending";

            const matchesStatus =
                statusFilter === "all" ||
                status === statusFilter;

            return matchesSearch && matchesStatus;
        });
    }, [customers, search, statusFilter]);

    const formatDate = (date) => {
        if (!date) return "Not available";

        return new Date(date).toLocaleDateString("en-LK", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        });
    };

    const getStatusIcon = (status) => {
        switch (status) {
            case "approved":
                return <CheckCircle2 size={14} />;

            case "suspended":
                return <XCircle size={14} />;

            case "rejected":
                return <XCircle size={14} />;

            default:
                return <Clock3 size={14} />;
        }
    };

    const getStatusLabel = (status) => {
        switch (status) {
            case "approved":
                return "Active";
            case "suspended":
                return "Suspended";
            case "rejected":
                return "Rejected";
            case "pending":
                return "Pending";
            default:
                return status || "Unknown";
        }
    };

    const getStatusClass = (status) => {
        switch (status) {
            case "approved":
                return "customer-status-approved";
            case "suspended":
                return "customer-status-suspended";
            case "rejected":
                return "customer-status-rejected";
            case "pending":
                return "customer-status-pending";
            default:
                return "customer-status-unknown";
        }
    };

    return (
        <div className="all-customers-page">

            <div className="customers-page-header">
                <div className="customers-header-content">
                    <span className="customers-eyebrow">
                        CUSTOMER MANAGEMENT
                    </span>

                    <h1>All Customers</h1>

                    <p>
                        Manage and monitor all registered customers
                        across the Vehicle Assistance platform.
                    </p>
                </div>

                <button
                    className="customers-refresh-btn"
                    onClick={fetchCustomers}
                    disabled={loading}
                >
                    <RefreshCw
                        size={17}
                        className={loading ? "customers-spin" : ""}
                    />
                    Refresh Data
                </button>
            </div>

            {error && (
                <div className="customers-error">
                    <AlertCircle size={19} />
                    <span>{error}</span>
                </div>
            )}

            <div className="customers-summary-grid">

                <div className="customers-summary-card customers-total-card">
                    <div className="customers-summary-info">
                        <span>Total Customers</span>
                        <h2>{summary.totalCustomers}</h2>
                        <p>Registered accounts</p>
                    </div>

                    <div className="customers-summary-icon">
                        <Users size={25} />
                    </div>
                </div>

                <div className="customers-summary-card customers-active-card">
                    <div className="customers-summary-info">
                        <span>Active Customers</span>
                        <h2>{summary.activeCustomers}</h2>
                        <p>Approved accounts</p>
                    </div>

                    <div className="customers-summary-icon">
                        <UserCheck size={25} />
                    </div>
                </div>

                <div className="customers-summary-card customers-inactive-card">
                    <div className="customers-summary-info">
                        <span>Inactive Customers</span>
                        <h2>{summary.inactiveCustomers}</h2>
                        <p>Other account statuses</p>
                    </div>

                    <div className="customers-summary-icon">
                        <TrendingUp size={25} />
                    </div>
                </div>

            </div>

            <div className="customers-directory-section">

                <div className="customers-directory-header">
                    <div>
                        <span className="customers-section-label">
                            CUSTOMER DIRECTORY
                        </span>

                        <h2>Registered Customers</h2>

                        <p>
                            View customer information and booking activity.
                        </p>
                    </div>

                    <div className="customers-count-badge">
                        <Users size={15} />
                        {filteredCustomers.length} Customers
                    </div>
                </div>

                <div className="customers-toolbar">

                    <div className="customers-search-box">
                        <Search size={19} />

                        <input
                            type="text"
                            placeholder="Search by name, email or phone number..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                    </div>

                    <select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                    >
                        <option value="all">All Statuses</option>
                        <option value="approved">Active</option>
                        <option value="pending">Pending</option>
                        <option value="suspended">Suspended</option>
                        <option value="rejected">Rejected</option>
                    </select>

                </div>

                {loading ? (
                    <div className="customers-state">
                        <RefreshCw
                            size={35}
                            className="customers-spin"
                        />
                        <h3>Loading Customers</h3>
                        <p>Please wait while we retrieve customer information.</p>
                    </div>
                ) : filteredCustomers.length === 0 ? (
                    <div className="customers-state">
                        <div className="customers-empty-icon">
                            <Users size={34} />
                        </div>

                        <h3>
                            {customers.length === 0
                                ? "No Customers Found"
                                : "No Matching Customers"}
                        </h3>

                        <p>
                            {customers.length === 0
                                ? "Registered customers will appear here."
                                : "Try changing your search or status filter."}
                        </p>

                        {(search || statusFilter !== "all") && (
                            <button
                                className="customers-clear-btn"
                                onClick={() => {
                                    setSearch("");
                                    setStatusFilter("all");
                                }}
                            >
                                Clear Filters
                            </button>
                        )}
                    </div>
                ) : (
                    <div className="customers-table-wrapper">
                        <table className="customers-table">
                            <thead>
                                <tr>
                                    <th>Customer</th>
                                    <th>Contact Information</th>
                                    <th>Registered Date</th>
                                    <th>Bookings</th>
                                    <th>Completed</th>
                                    <th>Account Status</th>
                                </tr>
                            </thead>

                            <tbody>
                                {filteredCustomers.map((customer) => {
                                    const status =
                                        customer.accountStatus || "pending";

                                    return (
                                        <tr key={customer._id}>
                                            <td>
                                                <div className="customer-profile-cell">
                                                    <div className="customer-table-avatar">
                                                        <UserRound size={21} />
                                                    </div>

                                                    <div className="customer-table-identity">
                                                        <strong>
                                                            {customer.name || "Unknown Customer"}
                                                        </strong>
                                                        <span>
                                                            Customer Account
                                                        </span>
                                                    </div>
                                                </div>
                                            </td>

                                            <td>
                                                <div className="customer-contact-cell">
                                                    <div>
                                                        <Mail size={14} />
                                                        <span>
                                                            {customer.email || "No email"}
                                                        </span>
                                                    </div>

                                                    <div>
                                                        <Phone size={14} />
                                                        <span>
                                                            {customer.phone || "No phone"}
                                                        </span>
                                                    </div>
                                                </div>
                                            </td>

                                            <td>
                                                <div className="customer-date-cell">
                                                    <CalendarDays size={16} />
                                                    <span>
                                                        {formatDate(customer.createdAt)}
                                                    </span>
                                                </div>
                                            </td>

                                            <td>
                                                <span className="customer-booking-count">
                                                    <ClipboardList size={15} />
                                                    {customer.totalBookings ?? 0}
                                                </span>
                                            </td>

                                            <td>
                                                <span className="customer-completed-count">
                                                    <CheckCircle2 size={15} />
                                                    {customer.completedBookings ?? 0}
                                                </span>
                                            </td>

                                            <td>
                                                <span className={`customer-status-badge ${getStatusClass(status)}`}>
                                                    {getStatusIcon(status)}
                                                    {getStatusLabel(status)}
                                                </span>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}

                {!loading && filteredCustomers.length > 0 && (
                    <div className="customers-table-footer">
                        Showing <strong>{filteredCustomers.length}</strong> of{" "}
                        <strong>{customers.length}</strong> registered customers
                    </div>
                )}

            </div>
        </div>
    );
}

export default AllCustomers;

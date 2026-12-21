
import { useEffect, useState } from "react";
import {
    Users,
    Search,
    RefreshCw,
    UserRound,
    Mail,
    Phone,
    MapPin,
    Star,
    CheckCircle2,
    XCircle,
    AlertCircle,
    Lock,
    Unlock,
    ShieldAlert
} from "lucide-react";

import Swal from "sweetalert2";
import api from "../../services/api";
import "./AllProviders.css";

function AllProviders() {
    const [providers, setProviders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [processingId, setProcessingId] = useState(null);
    const [searchTerm, setSearchTerm] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const fetchProviders = async () => {
        setLoading(true);
        setError("");

        try {
            const response = await api.get("/admin/providers");
            setProviders(response.data.providers || []);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to load service providers."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchProviders();
    }, []);

    const showError = (message) => {
        Swal.fire({
            icon: "error",
            title: "Action Failed",
            text: message,
            confirmButtonText: "OK",
            confirmButtonColor: "#087F5B"
        });
    };

    const showSuccess = (message) => {
        Swal.fire({
            icon: "success",
            title: "Successful!",
            text: message,
            confirmButtonText: "OK",
            confirmButtonColor: "#087F5B",
            timer: 2200,
            timerProgressBar: true
        });
    };

    const handleStatusChange = async (provider, action) => {
        const isActivating = action === "activate";
        const actionLabel = isActivating ? "activate" : "deactivate";

        const result = await Swal.fire({
            title: isActivating
                ? "Activate Provider?"
                : "Deactivate Provider?",
            html: `
                <p style="color:#64748b;font-size:14px;margin-bottom:8px;">
                    Are you sure you want to ${actionLabel} this provider?
                </p>
                <div style="
                    padding:12px;
                    background:#f0fdf4;
                    border-radius:10px;
                    color:#166534;
                    font-weight:700;
                    font-size:14px;
                ">
                    ${provider.name || "Service Provider"}
                </div>
            `,
            icon: isActivating ? "question" : "warning",
            showCancelButton: true,
            confirmButtonText: isActivating
                ? "Yes, Activate"
                : "Yes, Deactivate",
            cancelButtonText: "Cancel",
            confirmButtonColor: isActivating ? "#087F5B" : "#E47728",
            cancelButtonColor: "#64748b",
            reverseButtons: true,
            focusCancel: true
        });

        if (!result.isConfirmed) return;

        setProcessingId(provider._id);
        setError("");
        setSuccess("");

        try {
            await api.patch(`/admin/providers/${provider._id}/${action}`);

            setSuccess(`Provider successfully ${actionLabel}d.`);

            showSuccess(
                isActivating
                    ? "Provider account has been activated successfully."
                    : "Provider account has been deactivated successfully."
            );

            await fetchProviders();
        } catch (err) {
            showError(
                err.response?.data?.message ||
                `Unable to ${actionLabel} provider.`
            );
        } finally {
            setProcessingId(null);
        }
    };

    const handleLockProvider = async (profile, providerName) => {
        if (!profile?._id) {
            showError(
                "Provider profile ID is missing. Unable to lock account."
            );
            return;
        }

        const result = await Swal.fire({
            title: "Lock Provider Account",
            html: `
                <p style="color:#64748b;font-size:13px;margin-bottom:15px;">
                    Enter a reason for manually locking this provider account.
                </p>
                <div style="
                    padding:10px 13px;
                    background:#fff7ed;
                    border:1px solid #fed7aa;
                    border-radius:10px;
                    color:#9a3412;
                    font-size:13px;
                    font-weight:700;
                    margin-bottom:15px;
                ">
                    ${providerName || "Service Provider"}
                </div>
            `,
            input: "textarea",
            inputPlaceholder: "Enter the reason for locking this account...",
            inputAttributes: {
                "aria-label": "Account lock reason",
                maxlength: 500,
                rows: 4,
                style: "resize:vertical;min-height:110px;font-size:14px;"
            },
            inputValidator: (value) => {
                if (!value || !value.trim()) {
                    return "Please enter a reason before locking the account.";
                }

                if (value.trim().length < 5) {
                    return "Please enter a reason with at least 5 characters.";
                }

                return undefined;
            },
            icon: "warning",
            showCancelButton: true,
            confirmButtonText: "Lock Account",
            cancelButtonText: "Cancel",
            confirmButtonColor: "#E47728",
            cancelButtonColor: "#64748b",
            reverseButtons: true,
            focusCancel: true
        });

        if (!result.isConfirmed) return;

        setProcessingId(profile._id);
        setError("");
        setSuccess("");

        try {
            await api.patch(`/admin/providers/${profile._id}/lock`, {
                reason: result.value.trim()
            });

            setSuccess("Provider account successfully locked.");

            showSuccess(
                "The provider account has been locked successfully."
            );

            await fetchProviders();
        } catch (err) {
            showError(
                err.response?.data?.message ||
                "Unable to lock provider account."
            );
        } finally {
            setProcessingId(null);
        }
    };

    const handleUnlockProvider = async (profile, providerName) => {
        if (!profile?._id) {
            showError(
                "Provider profile ID is missing. Unable to unlock account."
            );
            return;
        }

        const result = await Swal.fire({
            title: "Unlock Provider Account?",
            html: `
                <p style="color:#64748b;font-size:14px;margin-bottom:8px;">
                    Are you sure you want to restore access to this provider?
                </p>
                <div style="
                    padding:12px;
                    background:#f0fdf4;
                    border-radius:10px;
                    color:#166534;
                    font-weight:700;
                    font-size:14px;
                ">
                    ${providerName || "Service Provider"}
                </div>
            `,
            icon: "question",
            showCancelButton: true,
            confirmButtonText: "Yes, Unlock",
            cancelButtonText: "Cancel",
            confirmButtonColor: "#087F5B",
            cancelButtonColor: "#64748b",
            reverseButtons: true,
            focusCancel: true
        });

        if (!result.isConfirmed) return;

        setProcessingId(profile._id);
        setError("");
        setSuccess("");

        try {
            await api.patch(`/admin/providers/${profile._id}/unlock`);

            setSuccess("Provider account successfully unlocked.");

            showSuccess(
                "The provider account has been unlocked successfully."
            );

            await fetchProviders();
        } catch (err) {
            showError(
                err.response?.data?.message ||
                "Unable to unlock provider account."
            );
        } finally {
            setProcessingId(null);
        }
    };

    const filteredProviders = providers.filter((provider) => {
        const profile = provider.providerProfile || {};

        const searchValue = [
            provider.name,
            provider.email,
            provider.phone,
            profile.businessName,
            profile.address
        ]
            .filter(Boolean)
            .join(" ")
            .toLowerCase();

        const matchesSearch = searchValue.includes(
            searchTerm.trim().toLowerCase()
        );

        const matchesStatus =
            statusFilter === "all" ||
            provider.accountStatus === statusFilter;

        return matchesSearch && matchesStatus;
    });

    return (
        <div className="all-providers-page">
            <div className="all-providers-heading">
                <div>
                    <span className="all-providers-eyebrow">
                        PROVIDER MANAGEMENT
                    </span>
                    <h1>All Service Providers</h1>
                    <p>
                        Manage approved service providers and monitor their
                        account status.
                    </p>
                </div>

                <button
                    type="button"
                    className="all-providers-refresh"
                    onClick={fetchProviders}
                    disabled={loading}
                >
                    <RefreshCw size={17} />
                    Refresh
                </button>
            </div>

            <div className="all-providers-summary">
                <div className="all-providers-summary-icon">
                    <Users size={24} />
                </div>

                <div>
                    <span>Total Providers</span>
                    <strong>{loading ? "..." : providers.length}</strong>
                </div>
            </div>

            {error && (
                <div className="all-providers-error" role="alert">
                    <AlertCircle size={18} />
                    {error}
                </div>
            )}

            {success && (
                <div
                    role="status"
                    style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "10px",
                        padding: "13px 16px",
                        marginBottom: "18px",
                        borderRadius: "10px",
                        color: "#047857",
                        background: "#ecfdf5",
                        border: "1px solid #a7f3d0",
                        fontSize: "14px",
                        fontWeight: 600
                    }}
                >
                    <CheckCircle2 size={18} />
                    {success}
                </div>
            )}

            <div className="all-providers-toolbar">
                <div className="all-providers-search">
                    <Search size={18} />
                    <input
                        type="search"
                        placeholder="Search by name, email or business..."
                        value={searchTerm}
                        onChange={(event) => setSearchTerm(event.target.value)}
                    />
                </div>

                <select
                    value={statusFilter}
                    onChange={(event) => setStatusFilter(event.target.value)}
                    aria-label="Filter by account status"
                >
                    <option value="all">All Statuses</option>
                    <option value="approved">Approved</option>
                    <option value="suspended">Suspended</option>
                </select>
            </div>

            <div className="all-providers-list-heading">
                <div>
                    <h2>Provider Directory</h2>
                    <p>Review provider details and manage access.</p>
                </div>

                <span>{filteredProviders.length} Providers</span>
            </div>

            {loading ? (
                <div className="all-providers-empty">
                    <RefreshCw size={28} className="all-providers-spinner" />
                    <h3>Loading providers...</h3>
                </div>
            ) : filteredProviders.length === 0 ? (
                <div className="all-providers-empty">
                    <Users size={38} />
                    <h3>No Providers Found</h3>
                    <p>Try changing your search or status filter.</p>
                </div>
            ) : (
                <div className="all-providers-grid">
                    {filteredProviders.map((provider) => {
                        const profile = provider.providerProfile || {};
                        const isApproved = provider.accountStatus === "approved";
                        const isLocked = profile.isLocked === true;
                        const isProcessing =
                            processingId === provider._id ||
                            processingId === profile._id;

                        return (
                            <article
                                className="all-provider-card"
                                key={provider._id}
                            >
                                <div className="all-provider-top">
                                    <div className="all-provider-avatar">
                                        <UserRound size={25} />
                                    </div>

                                    <span
                                        className={`all-provider-status ${
                                            isApproved
                                                ? "status-approved"
                                                : "status-suspended"
                                        }`}
                                    >
                                        {isApproved ? (
                                            <CheckCircle2 size={13} />
                                        ) : (
                                            <XCircle size={13} />
                                        )}
                                        {provider.accountStatus}
                                    </span>
                                </div>

                                <div className="all-provider-identity">
                                    <h3>{provider.name}</h3>
                                    <p>
                                        {profile.businessName ||
                                            "Business profile not available"}
                                    </p>
                                </div>

                                {isLocked && (
                                    <div
                                        style={{
                                            display: "flex",
                                            alignItems: "center",
                                            gap: "8px",
                                            padding: "10px 12px",
                                            marginTop: "12px",
                                            borderRadius: "10px",
                                            background: "#fff7ed",
                                            border: "1px solid #fed7aa",
                                            color: "#c2410c",
                                            fontSize: "12px",
                                            fontWeight: 700
                                        }}
                                    >
                                        <ShieldAlert size={16} />
                                        Account Locked -{" "}
                                        {profile.lockType === "manual"
                                            ? "Manual"
                                            : "Automatic"}
                                    </div>
                                )}

                                <div className="all-provider-details">
                                    <div>
                                        <Mail size={15} />
                                        <span>{provider.email}</span>
                                    </div>

                                    <div>
                                        <Phone size={15} />
                                        <span>{provider.phone}</span>
                                    </div>

                                    <div>
                                        <MapPin size={15} />
                                        <span>
                                            {profile.address ||
                                                "Address not available"}
                                        </span>
                                    </div>

                                    <div>
                                        <Star size={15} />
                                        <span>
                                            {Number(profile.averageRating || 0).toFixed(1)}
                                            {" "}({profile.totalReviews || 0} reviews)
                                        </span>
                                    </div>
                                </div>

                                {isLocked && profile.lockReason && (
                                    <div
                                        style={{
                                            marginTop: "12px",
                                            padding: "11px",
                                            background: "#fff7ed",
                                            borderRadius: "9px",
                                            color: "#9a3412",
                                            fontSize: "12px",
                                            lineHeight: 1.6
                                        }}
                                    >
                                        <strong>Lock Reason:</strong>
                                        <p style={{ margin: "4px 0 0" }}>
                                            {profile.lockReason}
                                        </p>
                                    </div>
                                )}

                                <div className="all-provider-action">
                                    <button
                                        type="button"
                                        className={
                                            isApproved
                                                ? "all-provider-deactivate"
                                                : "all-provider-activate"
                                        }
                                        disabled={isProcessing}
                                        onClick={() =>
                                            handleStatusChange(
                                                provider,
                                                isApproved ? "deactivate" : "activate"
                                            )
                                        }
                                    >
                                        {isProcessing ? (
                                            <RefreshCw size={16} />
                                        ) : isApproved ? (
                                            <XCircle size={16} />
                                        ) : (
                                            <CheckCircle2 size={16} />
                                        )}

                                        {isProcessing
                                            ? "Processing..."
                                            : isApproved
                                                ? "Deactivate Provider"
                                                : "Activate Provider"}
                                    </button>

                                    <button
                                        type="button"
                                        disabled={isProcessing}
                                        onClick={() =>
                                            isLocked
                                                ? handleUnlockProvider(
                                                    profile,
                                                    provider.name
                                                )
                                                : handleLockProvider(
                                                    profile,
                                                    provider.name
                                                )
                                        }
                                        style={{
                                            width: "100%",
                                            marginTop: "10px",
                                            padding: "11px 14px",
                                            border: "none",
                                            borderRadius: "9px",
                                            display: "flex",
                                            alignItems: "center",
                                            justifyContent: "center",
                                            gap: "8px",
                                            background: isLocked
                                                ? "#dcfce7"
                                                : "#ffedd5",
                                            color: isLocked
                                                ? "#166534"
                                                : "#c2410c",
                                            fontSize: "13px",
                                            fontWeight: 700,
                                            cursor: isProcessing
                                                ? "not-allowed"
                                                : "pointer",
                                            opacity: isProcessing ? 0.6 : 1
                                        }}
                                    >
                                        {isProcessing ? (
                                            <RefreshCw size={16} />
                                        ) : isLocked ? (
                                            <Unlock size={16} />
                                        ) : (
                                            <Lock size={16} />
                                        )}

                                        {isProcessing
                                            ? "Processing..."
                                            : isLocked
                                                ? "Unlock Provider Account"
                                                : "Lock Provider Account"}
                                    </button>
                                </div>
                            </article>
                        );
                    })}
                </div>
            )}
        </div>
    );
}

export default AllProviders;

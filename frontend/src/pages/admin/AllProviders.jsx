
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
    AlertCircle
} from "lucide-react";

import api from "../../services/api";
import "./AllProviders.css";

function AllProviders() {
    const [providers, setProviders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [processingId, setProcessingId] = useState(null);
    const [searchTerm, setSearchTerm] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");
    const [error, setError] = useState("");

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

    const handleStatusChange = async (providerId, action) => {
        const actionLabel = action === "activate" ? "activate" : "deactivate";

        const confirmed = window.confirm(
            `Are you sure you want to ${actionLabel} this provider?`
        );

        if (!confirmed) return;

        setProcessingId(providerId);
        setError("");

        try {
            await api.patch(`/admin/providers/${providerId}/${action}`);
            await fetchProviders();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                `Unable to ${actionLabel} provider.`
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
                        const isProcessing = processingId === provider._id;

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
                                    <p>{profile.businessName || "Business profile not available"}</p>
                                </div>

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
                                            {profile.address || "Address not available"}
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
                                                provider._id,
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

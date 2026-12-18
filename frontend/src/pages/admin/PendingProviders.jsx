
import { useEffect, useState } from "react";
import {
    Clock3,
    CheckCircle2,
    XCircle,
    RefreshCw,
    UserRound,
    Mail,
    Phone,
    CalendarDays,
    AlertCircle
} from "lucide-react";

import api from "../../services/api";
import "./PendingProviders.css";

function PendingProviders() {
    const [providers, setProviders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [processingId, setProcessingId] = useState(null);
    const [error, setError] = useState("");

    const fetchPendingProviders = async () => {
        setLoading(true);
        setError("");

        try {
            const response = await api.get("/admin/providers/pending");

            setProviders(response.data.providers || []);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to load pending provider applications."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchPendingProviders();
    }, []);

    const handleProviderAction = async (providerId, action) => {
        const actionLabel = action === "approve" ? "approve" : "reject";

        const confirmed = window.confirm(
            `Are you sure you want to ${actionLabel} this provider application?`
        );

        if (!confirmed) return;

        setProcessingId(providerId);
        setError("");

        try {
            await api.patch(`/admin/providers/${providerId}/${action}`);
            await fetchPendingProviders();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                `Unable to ${actionLabel} provider application.`
            );
        } finally {
            setProcessingId(null);
        }
    };

    const formatDate = (date) => {
        if (!date) return "Not available";

        return new Date(date).toLocaleDateString("en-LK", {
            year: "numeric",
            month: "short",
            day: "numeric"
        });
    };

    return (
        <div className="pending-providers-page">
            <div className="pending-page-heading">
                <div>
                    <span className="pending-page-eyebrow">
                        PROVIDER MANAGEMENT
                    </span>
                    <h1>Pending Applications</h1>
                    <p>
                        Review new service provider registrations before
                        granting platform access.
                    </p>
                </div>

                <button
                    type="button"
                    className="pending-refresh-button"
                    onClick={fetchPendingProviders}
                    disabled={loading}
                >
                    <RefreshCw size={17} />
                    Refresh
                </button>
            </div>

            <div className="pending-summary-card">
                <div className="pending-summary-icon">
                    <Clock3 size={23} />
                </div>

                <div>
                    <span>Applications Awaiting Review</span>
                    <strong>{loading ? "..." : providers.length}</strong>
                </div>
            </div>

            {error && (
                <div className="pending-error" role="alert">
                    <AlertCircle size={18} />
                    {error}
                    <button type="button" onClick={fetchPendingProviders}>
                        Retry
                    </button>
                </div>
            )}

            <div className="pending-list-heading">
                <div>
                    <h2>Provider Applications</h2>
                    <p>Review the details before making a decision.</p>
                </div>

                <span className="pending-count">
                    {providers.length} Applications
                </span>
            </div>

            {loading ? (
                <div className="pending-empty-state">
                    <RefreshCw size={28} className="pending-loading-icon" />
                    <h3>Loading applications...</h3>
                    <p>Please wait while we retrieve provider details.</p>
                </div>
            ) : providers.length === 0 ? (
                <div className="pending-empty-state">
                    <CheckCircle2 size={38} />
                    <h3>No Pending Applications</h3>
                    <p>
                        All provider applications have been reviewed.
                    </p>
                </div>
            ) : (
                <div className="pending-provider-list">
                    {providers.map((provider) => (
                        <article
                            className="pending-provider-card"
                            key={provider._id}
                        >
                            <div className="pending-provider-top">
                                <div className="pending-provider-avatar">
                                    <UserRound size={25} />
                                </div>

                                <div className="pending-provider-heading">
                                    <h3>{provider.name}</h3>
                                    <span>
                                        <Clock3 size={13} />
                                        Awaiting Approval
                                    </span>
                                </div>

                                <span className="pending-status-badge">
                                    Pending
                                </span>
                            </div>

                            <div className="pending-provider-details">
                                <div>
                                    <Mail size={16} />
                                    <span>{provider.email}</span>
                                </div>

                                <div>
                                    <Phone size={16} />
                                    <span>{provider.phone}</span>
                                </div>

                                <div>
                                    <CalendarDays size={16} />
                                    <span>
                                        Registered {formatDate(provider.createdAt)}
                                    </span>
                                </div>
                            </div>

                            <div className="pending-provider-actions">
                                <button
                                    type="button"
                                    className="pending-reject-button"
                                    disabled={processingId === provider._id}
                                    onClick={() =>
                                        handleProviderAction(provider._id, "reject")
                                    }
                                >
                                    <XCircle size={17} />
                                    Reject
                                </button>

                                <button
                                    type="button"
                                    className="pending-approve-button"
                                    disabled={processingId === provider._id}
                                    onClick={() =>
                                        handleProviderAction(provider._id, "approve")
                                    }
                                >
                                    <CheckCircle2 size={17} />
                                    {processingId === provider._id
                                        ? "Processing..."
                                        : "Approve Provider"}
                                </button>
                            </div>
                        </article>
                    ))}
                </div>
            )}
        </div>
    );
}

export default PendingProviders;

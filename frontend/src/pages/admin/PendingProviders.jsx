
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
    AlertCircle,
    FileText,
    Eye,
    ShieldCheck,
    X,
    LockKeyhole
} from "lucide-react";

import api from "../../services/api";
import "./PendingProviders.css";

function PendingProviders() {
    const [providers, setProviders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [processingId, setProcessingId] = useState(null);
    const [error, setError] = useState("");

    const [selectedDocument, setSelectedDocument] = useState(null);
    const [documentLoading, setDocumentLoading] = useState(false);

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

    useEffect(() => {
        return () => {
            if (selectedDocument?.url) {
                URL.revokeObjectURL(selectedDocument.url);
            }
        };
    }, [selectedDocument]);

    const formatDate = (date) => {
        if (!date) return "Not available";

        return new Date(date).toLocaleDateString("en-LK", {
            year: "numeric",
            month: "short",
            day: "numeric"
        });
    };

    const getVerificationStatus = (provider) => {
        return provider.verificationStatus || "not_submitted";
    };

    const handleViewDocument = async (
        providerId,
        documentType,
        title
    ) => {
        setDocumentLoading(true);
        setError("");

        try {
            const response = await api.get(
                `/admin/providers/${providerId}/verification/documents/${documentType}`,
                {
                    responseType: "blob"
                }
            );

            const contentType =
                response.headers["content-type"] ||
                response.data.type ||
                "application/octet-stream";

            if (
                !contentType.includes("image/") &&
                !contentType.includes("application/pdf")
            ) {
                throw new Error("Unsupported document format.");
            }

            const blob = new Blob([response.data], {
                type: contentType
            });

            const url = URL.createObjectURL(blob);

            setSelectedDocument({
                url,
                type: contentType,
                title
            });
        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.message ||
                "Unable to open verification document."
            );
        } finally {
            setDocumentLoading(false);
        }
    };

    const handleVerifyDocuments = async (providerId) => {
        const confirmed = window.confirm(
            "Have you carefully reviewed the NIC and Driving Licence documents? Verify this provider's documents?"
        );

        if (!confirmed) return;

        setProcessingId(providerId);
        setError("");

        try {
            await api.patch(
                `/admin/providers/${providerId}/verification/verify`
            );

            await fetchPendingProviders();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to verify provider documents."
            );
        } finally {
            setProcessingId(null);
        }
    };

    const handleRejectVerification = async (providerId) => {
        const reason = window.prompt(
            "Enter the reason for rejecting provider verification:"
        );

        if (reason === null) return;

        if (!reason.trim()) {
            setError("Please enter a rejection reason.");
            return;
        }

        setProcessingId(providerId);
        setError("");

        try {
            await api.patch(
                `/admin/providers/${providerId}/verification/reject`,
                { reason: reason.trim() }
            );

            await fetchPendingProviders();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to reject provider verification."
            );
        } finally {
            setProcessingId(null);
        }
    };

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

    const renderDocumentButton = (
        provider,
        documentType,
        title,
        required = false
    ) => {
        const filename =
            provider.providerVerification?.documents?.[documentType];

        return (
            <div className="pending-document-item" key={documentType}>
                <div className="pending-document-info">
                    <div className="pending-document-icon">
                        <FileText size={19} />
                    </div>

                    <div>
                        <h4>{title}</h4>
                        <span className={filename ? "document-available" : "document-missing"}>
                            {filename
                                ? "Document uploaded"
                                : required
                                    ? "Required document missing"
                                    : "Not provided"}
                        </span>
                    </div>
                </div>

                {filename && (
                    <button
                        type="button"
                        className="pending-view-document"
                        disabled={documentLoading}
                        onClick={() =>
                            handleViewDocument(
                                provider._id,
                                documentType,
                                title
                            )
                        }
                    >
                        <Eye size={15} />
                        View
                    </button>
                )}
            </div>
        );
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

                    <button
                        type="button"
                        onClick={fetchPendingProviders}
                    >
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
                    <RefreshCw
                        size={28}
                        className="pending-loading-icon"
                    />

                    <h3>Loading applications...</h3>

                    <p>
                        Please wait while we retrieve provider details.
                    </p>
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
                    {providers.map((provider) => {
                        const verificationStatus =
                            getVerificationStatus(provider);

                        const isVerified =
                            verificationStatus === "verified";

                        const isProcessing =
                            processingId === provider._id;

                        return (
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

                                <div className="pending-verification-section">
                                    <div className="pending-verification-heading">
                                        <div>
                                            <ShieldCheck size={19} />

                                            <h3>Identity Verification</h3>
                                        </div>

                                        <span
                                            className={`pending-verification-badge ${verificationStatus}`}
                                        >
                                            {verificationStatus.replace("_", " ")}
                                        </span>
                                    </div>

                                    <div className="pending-document-list">
                                        {renderDocumentButton(
                                            provider,
                                            "nicDocument",
                                            "NIC Document",
                                            true
                                        )}

                                        {renderDocumentButton(
                                            provider,
                                            "drivingLicenceDocument",
                                            "Driving Licence",
                                            true
                                        )}

                                        {renderDocumentButton(
                                            provider,
                                            "businessRegistrationDocument",
                                            "Business Registration",
                                            false
                                        )}
                                    </div>

                                    {verificationStatus === "rejected" && (
                                        <div className="pending-rejection-reason">
                                            <strong>Rejection Reason</strong>
                                            <p>
                                                {provider.providerVerification?.rejectionReason ||
                                                    "No reason provided."}
                                            </p>
                                        </div>
                                    )}

                                    <div className="pending-verification-actions">
                                        <button
                                            type="button"
                                            className="pending-verification-reject"
                                            disabled={
                                                isProcessing ||
                                                isVerified
                                            }
                                            onClick={() =>
                                                handleRejectVerification(provider._id)
                                            }
                                        >
                                            <XCircle size={16} />
                                            Reject Documents
                                        </button>

                                        <button
                                            type="button"
                                            className="pending-verification-verify"
                                            disabled={
                                                isProcessing ||
                                                isVerified ||
                                                !provider.providerVerification?.documents?.nicDocument ||
                                                !provider.providerVerification?.documents?.drivingLicenceDocument
                                            }
                                            onClick={() =>
                                                handleVerifyDocuments(provider._id)
                                            }
                                        >
                                            <ShieldCheck size={16} />
                                            {isVerified
                                                ? "Documents Verified"
                                                : isProcessing
                                                    ? "Processing..."
                                                    : "Verify Documents"}
                                        </button>
                                    </div>
                                </div>

                                <div className="pending-provider-actions">
                                    <button
                                        type="button"
                                        className="pending-reject-button"
                                        disabled={isProcessing}
                                        onClick={() =>
                                            handleProviderAction(
                                                provider._id,
                                                "reject"
                                            )
                                        }
                                    >
                                        <XCircle size={17} />
                                        Reject Application
                                    </button>

                                    <button
                                        type="button"
                                        className="pending-approve-button"
                                        disabled={
                                            isProcessing || !isVerified
                                        }
                                        onClick={() =>
                                            handleProviderAction(
                                                provider._id,
                                                "approve"
                                            )
                                        }
                                        title={
                                            !isVerified
                                                ? "Verify provider documents before approval."
                                                : "Approve provider account"
                                        }
                                    >
                                        <CheckCircle2 size={17} />

                                        {isProcessing
                                            ? "Processing..."
                                            : "Approve Provider"}
                                    </button>
                                </div>

                                {!isVerified && (
                                    <div className="pending-approval-note">
                                        <LockKeyhole size={14} />
                                        Verify identity documents before approving
                                        this provider account.
                                    </div>
                                )}
                            </article>
                        );
                    })}
                </div>
            )}

            {selectedDocument && (
                <div
                    className="pending-document-modal"
                    onClick={() => setSelectedDocument(null)}
                >
                    <div
                        className="pending-document-modal-content"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <div className="pending-document-modal-header">
                            <div>
                                <FileText size={19} />
                                <h3>{selectedDocument.title}</h3>
                            </div>

                            <button
                                type="button"
                                onClick={() => setSelectedDocument(null)}
                                aria-label="Close document preview"
                            >
                                <X size={21} />
                            </button>
                        </div>

                        <div className="pending-document-preview">
                            {selectedDocument.type.includes("image/") ? (
                                <img
                                    src={selectedDocument.url}
                                    alt={selectedDocument.title}
                                />
                            ) : (
                                <iframe
                                    src={selectedDocument.url}
                                    title={selectedDocument.title}
                                />
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default PendingProviders;

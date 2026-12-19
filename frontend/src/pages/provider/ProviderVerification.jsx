
import { useEffect, useState } from "react";
import {
    ShieldCheck,
    ShieldAlert,
    Clock3,
    Upload,
    FileText,
    CheckCircle2,
    AlertCircle,
    RefreshCw,
    XCircle
} from "lucide-react";
import Swal from "sweetalert2";

import { useAuth } from "../../context/AuthContext";
import api from "../../services/api";
import "./ProviderVerification.css";

function ProviderVerification() {
    const { user, updateUser, refreshUser } = useAuth();

    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);

    const [nicDocument, setNicDocument] = useState(null);
    const [drivingLicenceDocument, setDrivingLicenceDocument] = useState(null);
    const [businessRegistrationDocument, setBusinessRegistrationDocument] =
        useState(null);

    const [errors, setErrors] = useState({});

    const verificationStatus = user?.verificationStatus || "not_submitted";
    const accountStatus = user?.accountStatus || "pending";

    useEffect(() => {
        const loadProfile = async () => {
            try {
                await refreshUser();
            } catch (error) {
                console.error("Verification Profile Error:", error);
            } finally {
                setLoading(false);
            }
        };

        loadProfile();
    }, []);

    const validateFile = (file, required = false) => {
        if (!file) {
            return required ? "This document is required." : "";
        }

        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "application/pdf"
        ];

        if (!allowedTypes.includes(file.type)) {
            return "Only JPG, PNG and PDF files are allowed.";
        }

        if (file.size > 5 * 1024 * 1024) {
            return "File size must be smaller than 5MB.";
        }

        return "";
    };

    const handleFileChange = (event, setter, fieldName, required = false) => {
        const file = event.target.files?.[0] || null;

        setter(file);

        const error = validateFile(file, required);

        setErrors((previous) => ({
            ...previous,
            [fieldName]: error
        }));
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        const newErrors = {
            nicDocument: validateFile(nicDocument, true),
            drivingLicenceDocument: validateFile(
                drivingLicenceDocument,
                true
            ),
            businessRegistrationDocument: validateFile(
                businessRegistrationDocument
            )
        };

        setErrors(newErrors);

        if (
            newErrors.nicDocument ||
            newErrors.drivingLicenceDocument ||
            newErrors.businessRegistrationDocument
        ) {
            return;
        }

        const formData = new FormData();

        formData.append("nicDocument", nicDocument);
        formData.append("drivingLicenceDocument", drivingLicenceDocument);

        if (businessRegistrationDocument) {
            formData.append(
                "businessRegistrationDocument",
                businessRegistrationDocument
            );
        }

        try {
            setSubmitting(true);

            const response = await api.patch(
                "/auth/resubmit-verification",
                formData
            );

            if (response.data.user) {
                updateUser(response.data.user);
            }

            try {
                await refreshUser();
            } catch (refreshError) {
                console.error("Profile Refresh Error:", refreshError);
            }

            setNicDocument(null);
            setDrivingLicenceDocument(null);
            setBusinessRegistrationDocument(null);
            setErrors({});

            event.target.reset();

            await Swal.fire({
                icon: "success",
                title: "Documents Submitted",
                text: response.data.message ||
                    "Your documents have been resubmitted successfully.",
                confirmButtonColor: "#16a085"
            });

        } catch (error) {
            Swal.fire({
                icon: "error",
                title: "Submission Failed",
                text: error.response?.data?.message ||
                    "Unable to resubmit your verification documents.",
                confirmButtonColor: "#e74c3c"
            });
        } finally {
            setSubmitting(false);
        }
    };

    const renderFileField = (
        label,
        description,
        fieldName,
        file,
        setter,
        required = false
    ) => (
        <div className="verification-file-field">
            <label htmlFor={fieldName}>
                <span>{label}</span>
                {required && <span className="verification-required">*</span>}
            </label>

            <p className="verification-file-description">
                {description}
            </p>

            <div className={`verification-upload-box ${errors[fieldName] ? "has-error" : ""}`}>
                <input
                    id={fieldName}
                    type="file"
                    accept=".jpg,.jpeg,.png,.pdf"
                    onChange={(event) =>
                        handleFileChange(
                            event,
                            setter,
                            fieldName,
                            required
                        )
                    }
                    disabled={submitting}
                />

                <label htmlFor={fieldName} className="verification-upload-label">
                    <Upload size={20} />
                    <span>Choose Document</span>
                </label>

                {file && (
                    <div className="verification-selected-file">
                        <FileText size={17} />
                        <span title={file.name}>{file.name}</span>
                        <CheckCircle2 size={17} className="file-success-icon" />
                    </div>
                )}

                {!file && (
                    <span className="verification-no-file">
                        No file selected
                    </span>
                )}
            </div>

            {errors[fieldName] && (
                <p className="verification-field-error">
                    {errors[fieldName]}
                </p>
            )}
        </div>
    );

    const renderStatus = () => {
        if (verificationStatus === "pending") {
            return (
                <div className="verification-status-card pending">
                    <div className="verification-status-icon">
                        <Clock3 size={30} />
                    </div>

                    <div>
                        <h3>Verification Under Review</h3>
                        <p>
                            Your identity documents have been submitted.
                            Our administration team is currently reviewing
                            your application.
                        </p>
                    </div>
                </div>
            );
        }

        if (verificationStatus === "verified") {
            return (
                <div className="verification-status-card verified">
                    <div className="verification-status-icon">
                        <ShieldCheck size={30} />
                    </div>

                    <div>
                        <h3>Identity Verified Successfully</h3>
                        <p>
                            Your submitted identity documents have been
                            reviewed and verified by the administrator.
                        </p>
                    </div>
                </div>
            );
        }

        if (verificationStatus === "rejected") {
            return (
                <div className="verification-status-card rejected">
                    <div className="verification-status-icon">
                        <ShieldAlert size={30} />
                    </div>

                    <div>
                        <h3>Verification Rejected</h3>
                        <p>
                            Your previous verification submission was rejected.
                            Please review the reason below and submit corrected
                            documents.
                        </p>
                    </div>
                </div>
            );
        }

        return (
            <div className="verification-status-card pending">
                <div className="verification-status-icon">
                    <AlertCircle size={30} />
                </div>

                <div>
                    <h3>Verification Not Submitted</h3>
                    <p>
                        Your verification documents have not been submitted.
                        Please contact the administrator for assistance.
                    </p>
                </div>
            </div>
        );
    };

    if (loading) {
        return (
            <div className="verification-loading">
                <RefreshCw size={28} className="verification-spinner" />
                <p>Loading verification details...</p>
            </div>
        );
    }

    return (
        <div className="provider-verification-page">
            <div className="verification-page-header">
                <div>
                    <span className="verification-eyebrow">
                        PROVIDER ACCOUNT
                    </span>
                    <h1>Identity Verification</h1>
                    <p>
                        View your verification status and manage your
                        identity document submissions.
                    </p>
                </div>

                <div className="verification-header-icon">
                    <ShieldCheck size={32} />
                </div>
            </div>

            <div className="verification-content">
                <section className="verification-main-card">
                    <div className="verification-card-heading">
                        <div>
                            <h2>Verification Status</h2>
                            <p>
                                Your current identity verification progress.
                            </p>
                        </div>

                        <span className={`verification-status-badge ${verificationStatus}`}>
                            {verificationStatus.replace("_", " ")}
                        </span>
                    </div>

                    {renderStatus()}

                    {verificationStatus === "rejected" && (
                        <div className="verification-rejection-reason">
                            <div className="rejection-reason-heading">
                                <XCircle size={19} />
                                <h3>Reason for Rejection</h3>
                            </div>

                            <p>
                                {user?.verificationRejectionReason ||
                                    "No specific rejection reason was provided. Please contact the administrator."}
                            </p>
                        </div>
                    )}

                    {verificationStatus === "verified" && (
                        <div className={`verification-account-status ${accountStatus}`}>
                            <AlertCircle size={19} />

                            <div>
                                <strong>Account Approval Status</strong>
                                <p>
                                    {accountStatus === "approved"
                                        ? "Your provider account is approved. You can access the available provider services."
                                        : "Your identity is verified, but your provider account is still waiting for admin approval."}
                                </p>
                            </div>
                        </div>
                    )}
                </section>

                {verificationStatus === "rejected" && (
                    <section className="verification-main-card resubmit-card">
                        <div className="verification-card-heading">
                            <div>
                                <h2>Resubmit Documents</h2>
                                <p>
                                    Upload corrected identity documents for
                                    another review.
                                </p>
                            </div>

                            <div className="resubmit-heading-icon">
                                <Upload size={23} />
                            </div>
                        </div>

                        <form onSubmit={handleSubmit}>
                            <div className="verification-form-grid">
                                {renderFileField(
                                    "National Identity Card (NIC)",
                                    "Upload a clear image or PDF of your NIC.",
                                    "nicDocument",
                                    nicDocument,
                                    setNicDocument,
                                    true
                                )}

                                {renderFileField(
                                    "Driving Licence",
                                    "Upload a clear image or PDF of your driving licence.",
                                    "drivingLicenceDocument",
                                    drivingLicenceDocument,
                                    setDrivingLicenceDocument,
                                    true
                                )}

                                {renderFileField(
                                    "Business Registration Certificate",
                                    "Optional. Upload your business registration document if applicable.",
                                    "businessRegistrationDocument",
                                    businessRegistrationDocument,
                                    setBusinessRegistrationDocument
                                )}
                            </div>

                            <div className="verification-upload-note">
                                <AlertCircle size={18} />
                                <p>
                                    Accepted formats: JPG, PNG and PDF.
                                    Maximum file size: 5MB per document.
                                </p>
                            </div>

                            <button
                                type="submit"
                                className="verification-submit-button"
                                disabled={submitting}
                            >
                                {submitting ? (
                                    <>
                                        <RefreshCw size={19} className="verification-spinner" />
                                        Submitting Documents...
                                    </>
                                ) : (
                                    <>
                                        <Upload size={19} />
                                        Resubmit Documents
                                    </>
                                )}
                            </button>
                        </form>
                    </section>
                )}

                <section className="verification-information-card">
                    <div className="verification-info-icon">
                        <ShieldCheck size={23} />
                    </div>

                    <div>
                        <h3>Why is verification important?</h3>
                        <p>
                            Identity verification helps maintain a trusted
                            provider network. Providers must pass identity
                            verification and receive account approval before
                            accessing operational services and accepting
                            bookings.
                        </p>
                    </div>
                </section>
            </div>
        </div>
    );
}

export default ProviderVerification;


import { useCallback, useEffect, useState } from "react";
import Swal from "sweetalert2";
import {
    Wallet,
    Clock,
    CheckCircle,
    AlertCircle,
    Upload,
    RefreshCw,
    Eye,
    FileText,
    CreditCard
} from "lucide-react";
import "./ProviderCommissions.css";

const API_URL = "http://localhost:5000/api";

const getToken = () => localStorage.getItem("vehicleAssistToken");

const formatCurrency = (amount) =>
    `Rs. ${Number(amount || 0).toLocaleString("en-LK", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    })}`;

const formatDate = (date) => {
    if (!date) return "-";

    return new Date(date).toLocaleString("en-LK", {
        year: "numeric",
        month: "short",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit"
    });
};

const ProviderCommissions = () => {
    const [summary, setSummary] = useState({
        totalCommission: 0,
        totalPaid: 0,
        dueAmount: 0,
        pendingApprovalAmount: 0
    });

    const [payments, setPayments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);

    const [amount, setAmount] = useState("");
    const [bankReference, setBankReference] = useState("");
    const [receipt, setReceipt] = useState(null);

    const [availableAmount, setAvailableAmount] = useState(0);

    const headers = useCallback(() => ({
        Authorization: `Bearer ${getToken()}`
    }), []);

    const handleApiError = async (response) => {
        let message = "Something went wrong.";

        try {
            const data = await response.json();
            message = data.message || data.error || message;
        } catch {
            // Keep the default error message.
        }

        if (response.status === 401) {
            throw new Error(
                "Your session has expired. Please log in again."
            );
        }

        throw new Error(message);
    };

    const fetchData = useCallback(async () => {
        setLoading(true);

        try {
            const token = getToken();

            if (!token) {
                throw new Error(
                    "Login session not found. Please log in again."
                );
            }

            const [summaryResponse, historyResponse] = await Promise.all([
                fetch(`${API_URL}/commission-payments/provider/summary`, {
                    headers: headers()
                }),
                fetch(`${API_URL}/commission-payments/provider/history`, {
                    headers: headers()
                })
            ]);

            if (!summaryResponse.ok) {
                await handleApiError(summaryResponse);
            }

            if (!historyResponse.ok) {
                await handleApiError(historyResponse);
            }

            const summaryData = await summaryResponse.json();
            const historyData = await historyResponse.json();

            const summaryInfo = summaryData.summary || summaryData;

            setSummary({
                totalCommission: Number(summaryInfo.totalCommission || 0),
                totalPaid: Number(summaryInfo.totalPaid || 0),
                dueAmount: Number(summaryInfo.dueAmount || 0),
                pendingApprovalAmount: Number(
                    summaryInfo.pendingApprovalAmount || 0
                )
            });

            setPayments(
                historyData.payments ||
                historyData.data ||
                []
            );

            setAvailableAmount(
                Math.max(
                    0,
                    Number(summaryInfo.dueAmount || 0) -
                    Number(summaryInfo.pendingApprovalAmount || 0)
                )
            );
        } catch (error) {
            Swal.fire({
                icon: "error",
                title: "Unable to Load Data",
                text: error.message
            });
        } finally {
            setLoading(false);
        }
    }, [headers]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!amount || Number(amount) <= 0) {
            Swal.fire("Invalid Amount", "Please enter a valid payment amount.", "warning");
            return;
        }

        if (Number(amount) > availableAmount) {
            Swal.fire(
                "Invalid Amount",
                `You can currently submit up to ${formatCurrency(availableAmount)}.`,
                "warning"
            );
            return;
        }

        if (!bankReference.trim()) {
            Swal.fire("Required", "Please enter your bank reference number.", "warning");
            return;
        }

        if (!receipt) {
            Swal.fire("Required", "Please upload your payment receipt.", "warning");
            return;
        }

        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "application/pdf"
        ];

        if (!allowedTypes.includes(receipt.type)) {
            Swal.fire(
                "Invalid File",
                "Only JPG, PNG and PDF files are allowed.",
                "warning"
            );
            return;
        }

        if (receipt.size > 5 * 1024 * 1024) {
            Swal.fire(
                "File Too Large",
                "Receipt size must be less than 5MB.",
                "warning"
            );
            return;
        }

        const confirmation = await Swal.fire({
            title: "Submit Payment?",
            text: "Your payment will be sent to Admin for approval.",
            icon: "question",
            showCancelButton: true,
            confirmButtonText: "Yes, Submit",
            cancelButtonText: "Cancel",
            confirmButtonColor: "#119b68"
        });

        if (!confirmation.isConfirmed) return;

        try {
            setSubmitting(true);

            const formData = new FormData();
            formData.append("amount", amount);
            formData.append("bankReference", bankReference.trim());
            formData.append("receipt", receipt);

            const response = await fetch(
                `${API_URL}/commission-payments/provider/submit`,
                {
                    method: "POST",
                    headers: headers(),
                    body: formData
                }
            );

            if (!response.ok) {
                await handleApiError(response);
            }

            const data = await response.json();

            await Swal.fire({
                icon: "success",
                title: "Payment Submitted",
                text: data.message || "Your payment receipt was submitted successfully.",
                confirmButtonColor: "#119b68"
            });

            setAmount("");
            setBankReference("");
            setReceipt(null);

            const fileInput = document.getElementById("commissionReceipt");

            if (fileInput) {
                fileInput.value = "";
            }

            await fetchData();
        } catch (error) {
            Swal.fire({
                icon: "error",
                title: "Submission Failed",
                text: error.message
            });
        } finally {
            setSubmitting(false);
        }
    };

    const viewReceipt = async (paymentId) => {
        try {
            const response = await fetch(
                `${API_URL}/commission-payments/${paymentId}/receipt`,
                {
                    headers: headers()
                }
            );

            if (!response.ok) {
                await handleApiError(response);
            }

            const blob = await response.blob();
            const fileURL = URL.createObjectURL(blob);

            window.open(fileURL, "_blank", "noopener,noreferrer");

            setTimeout(() => URL.revokeObjectURL(fileURL), 60000);
        } catch (error) {
            Swal.fire({
                icon: "error",
                title: "Unable to Open Receipt",
                text: error.message
            });
        }
    };

    const getStatusClass = (status) => {
        switch (status) {
            case "approved":
                return "approved";

            case "rejected":
                return "rejected";

            default:
                return "pending";
        }
    };

    if (loading) {
        return (
            <div className="provider-commissions-page">
                <div className="commission-loading">
                    <RefreshCw className="loading-icon" size={30} />
                    <p>Loading commission details...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="provider-commissions-page">
            <div className="commission-page-header">
                <div>
                    <h1>Commission & Payments</h1>
                    <p>
                        Manage your platform commission payments and view
                        payment history.
                    </p>
                </div>

                <button
                    type="button"
                    className="commission-refresh-btn"
                    onClick={fetchData}
                >
                    <RefreshCw size={17} />
                    Refresh
                </button>
            </div>

            <div className="commission-summary-grid">
                <div className="commission-summary-card total">
                    <div className="commission-card-icon">
                        <Wallet size={23} />
                    </div>
                    <div>
                        <span>Total Commission</span>
                        <h2>{formatCurrency(summary.totalCommission)}</h2>
                    </div>
                </div>

                <div className="commission-summary-card paid">
                    <div className="commission-card-icon">
                        <CheckCircle size={23} />
                    </div>
                    <div>
                        <span>Total Paid</span>
                        <h2>{formatCurrency(summary.totalPaid)}</h2>
                    </div>
                </div>

                <div className="commission-summary-card due">
                    <div className="commission-card-icon">
                        <AlertCircle size={23} />
                    </div>
                    <div>
                        <span>Outstanding Due</span>
                        <h2>{formatCurrency(summary.dueAmount)}</h2>
                    </div>
                </div>

                <div className="commission-summary-card pending">
                    <div className="commission-card-icon">
                        <Clock size={23} />
                    </div>
                    <div>
                        <span>Pending Approval</span>
                        <h2>
                            {formatCurrency(summary.pendingApprovalAmount)}
                        </h2>
                    </div>
                </div>
            </div>

            <div className="commission-content-grid">
                <div className="commission-form-card">
                    <div className="commission-section-heading">
                        <div className="commission-heading-icon">
                            <CreditCard size={21} />
                        </div>
                        <div>
                            <h2>Submit Commission Payment</h2>
                            <p>Upload your bank transfer receipt for verification.</p>
                        </div>
                    </div>

                    <div className="commission-available-box">
                        <span>Available Amount to Submit</span>
                        <strong>{formatCurrency(availableAmount)}</strong>
                    </div>

                    <form onSubmit={handleSubmit}>
                        <div className="commission-form-group">
                            <label>Payment Amount (Rs.)</label>
                            <input
                                type="number"
                                min="0.01"
                                step="0.01"
                                max={availableAmount}
                                value={amount}
                                onChange={(e) => setAmount(e.target.value)}
                                placeholder="Enter payment amount"
                                required
                            />
                        </div>

                        <div className="commission-form-group">
                            <label>Bank Reference Number</label>
                            <input
                                type="text"
                                value={bankReference}
                                onChange={(e) => setBankReference(e.target.value)}
                                placeholder="Enter bank transaction reference"
                                maxLength={100}
                                required
                            />
                        </div>

                        <div className="commission-form-group">
                            <label>Upload Payment Receipt</label>

                            <div className="commission-upload-box">
                                <Upload size={25} />
                                <p>
                                    {receipt
                                        ? receipt.name
                                        : "Choose your payment receipt"}
                                </p>
                                <span>JPG, PNG or PDF (Maximum 5MB)</span>

                                <input
                                    id="commissionReceipt"
                                    type="file"
                                    accept=".jpg,.jpeg,.png,.pdf"
                                    onChange={(e) =>
                                        setReceipt(e.target.files?.[0] || null)
                                    }
                                    required
                                />
                            </div>
                        </div>

                        <button
                            type="submit"
                            className="commission-submit-btn"
                            disabled={submitting || availableAmount <= 0}
                        >
                            <Upload size={18} />
                            {submitting ? "Submitting..." : "Submit Payment"}
                        </button>
                    </form>
                </div>

                <div className="commission-info-card">
                    <div className="commission-section-heading">
                        <div className="commission-heading-icon orange">
                            <AlertCircle size={21} />
                        </div>
                        <div>
                            <h2>Payment Information</h2>
                            <p>Important details about commission payments.</p>
                        </div>
                    </div>

                    <div className="commission-info-item">
                        <CheckCircle size={19} />
                        <p>
                            Commission is calculated at the existing 10%
                            platform rate.
                        </p>
                    </div>

                    <div className="commission-info-item">
                        <CheckCircle size={19} />
                        <p>
                            Make your payment through a bank transfer and
                            upload the transaction receipt.
                        </p>
                    </div>

                    <div className="commission-info-item">
                        <Clock size={19} />
                        <p>
                            Submitted payments remain pending until Admin
                            reviews and approves them.
                        </p>
                    </div>

                    <div className="commission-info-item">
                        <FileText size={19} />
                        <p>
                            You can view the status and receipt of your
                            previous submissions below.
                        </p>
                    </div>
                </div>
            </div>

            <div className="commission-history-card">
                <div className="commission-history-heading">
                    <div>
                        <h2>Payment History</h2>
                        <p>Track all your submitted commission payments.</p>
                    </div>

                    <span className="commission-history-count">
                        {payments.length} Payments
                    </span>
                </div>

                <div className="commission-table-wrapper">
                    <table className="commission-history-table">
                        <thead>
                            <tr>
                                <th>Date</th>
                                <th>Reference</th>
                                <th>Amount</th>
                                <th>Status</th>
                                <th>Admin Note</th>
                                <th>Receipt</th>
                            </tr>
                        </thead>

                        <tbody>
                            {payments.length > 0 ? (
                                payments.map((payment) => (
                                    <tr key={payment._id}>
                                        <td>{formatDate(payment.createdAt)}</td>
                                        <td>
                                            {payment.bankReference || "-"}
                                        </td>
                                        <td className="commission-amount-cell">
                                            {formatCurrency(payment.amount)}
                                        </td>
                                        <td>
                                            <span
                                                className={`commission-status ${getStatusClass(payment.paymentStatus)}`}
                                            >
                                                {payment.paymentStatus || "pending"}
                                            </span>
                                        </td>
                                        <td>
                                            {payment.adminNote || "-"}
                                        </td>
                                        <td>
                                            <button
                                                type="button"
                                                className="commission-receipt-btn"
                                                onClick={() =>
                                                    viewReceipt(payment._id)
                                                }
                                            >
                                                <Eye size={16} />
                                                View
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan="6">
                                        <div className="commission-empty-state">
                                            <FileText size={35} />
                                            <h3>No Payment History</h3>
                                            <p>
                                                Your submitted payments will
                                                appear here.
                                            </p>
                                        </div>
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default ProviderCommissions;

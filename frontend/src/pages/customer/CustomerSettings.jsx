
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
    Settings,
    ShieldCheck,
    LockKeyhole,
    Eye,
    EyeOff,
    Save,
    RefreshCw,
    UserRound,
    Mail,
    Phone,
    CheckCircle2,
    AlertCircle,
    ArrowRight,
    KeyRound
} from "lucide-react";
import api from "../../services/api";
import "./CustomerSettings.css";

function CustomerSettings() {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [saving, setSaving] = useState(false);

    const [message, setMessage] = useState({
        type: "",
        text: ""
    });

    const [passwordData, setPasswordData] = useState({
        currentPassword: "",
        newPassword: "",
        confirmPassword: ""
    });

    const [showPasswords, setShowPasswords] = useState({
        current: false,
        new: false,
        confirm: false
    });

    const fetchUser = async (isRefresh = false) => {
        try {
            if (isRefresh) {
                setRefreshing(true);
            } else {
                setLoading(true);
            }

            const response = await api.get("/auth/me");
            const userData = response.data.user || response.data;

            setUser(userData);
        } catch (error) {
            setMessage({
                type: "error",
                text: error.response?.data?.message || "Unable to load account information."
            });
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    useEffect(() => {
        fetchUser();
    }, []);

    const handlePasswordChange = (e) => {
        const { name, value } = e.target;

        setPasswordData((prev) => ({
            ...prev,
            [name]: value
        }));
    };

    const togglePassword = (field) => {
        setShowPasswords((prev) => ({
            ...prev,
            [field]: !prev[field]
        }));
    };

    const handlePasswordSubmit = async (e) => {
        e.preventDefault();
        setMessage({ type: "", text: "" });

        const {
            currentPassword,
            newPassword,
            confirmPassword
        } = passwordData;

        if (!currentPassword || !newPassword || !confirmPassword) {
            setMessage({
                type: "error",
                text: "Please complete all password fields."
            });
            return;
        }

        if (newPassword.length < 8) {
            setMessage({
                type: "error",
                text: "New password must contain at least 8 characters."
            });
            return;
        }

        if (newPassword !== confirmPassword) {
            setMessage({
                type: "error",
                text: "New password and confirmation do not match."
            });
            return;
        }

        if (currentPassword === newPassword) {
            setMessage({
                type: "error",
                text: "Your new password must be different from your current password."
            });
            return;
        }

        try {
            setSaving(true);

            const response = await api.patch("/auth/change-password", {
                currentPassword,
                newPassword,
                confirmPassword
            });

            setPasswordData({
                currentPassword: "",
                newPassword: "",
                confirmPassword: ""
            });

            setShowPasswords({
                current: false,
                new: false,
                confirm: false
            });

            setMessage({
                type: "success",
                text: response.data.message || "Your password has been changed successfully."
            });
        } catch (error) {
            setMessage({
                type: "error",
                text: error.response?.data?.message || "Unable to change your password."
            });
        } finally {
            setSaving(false);
        }
    };

    const getStatus = (status) => {
        if (!status) return "Active";

        return status.charAt(0).toUpperCase() + status.slice(1);
    };

    if (loading) {
        return (
            <div className="customer-settings-loading">
                <div className="customer-settings-spinner"></div>
                <p>Loading your settings...</p>
            </div>
        );
    }

    return (
        <div className="customer-settings-page">
            <div className="customer-settings-heading">
                <div>
                    <span className="customer-settings-eyebrow">
                        ACCOUNT PREFERENCES
                    </span>

                    <h1>
                        Settings <span>& Security</span>
                    </h1>

                    <p>
                        Manage your account information and keep your account secure.
                    </p>
                </div>

                <button
                    type="button"
                    className="customer-settings-refresh"
                    onClick={() => fetchUser(true)}
                    disabled={refreshing}
                >
                    <RefreshCw
                        size={16}
                        className={refreshing ? "customer-settings-spinning" : ""}
                    />
                    Refresh
                </button>
            </div>

            {message.text && (
                <div className={`customer-settings-message ${message.type}`}>
                    {message.type === "success" ? (
                        <CheckCircle2 size={19} />
                    ) : (
                        <AlertCircle size={19} />
                    )}

                    <span>{message.text}</span>

                    <button
                        type="button"
                        onClick={() => setMessage({ type: "", text: "" })}
                        aria-label="Dismiss message"
                    >
                        ×
                    </button>
                </div>
            )}

            <div className="customer-settings-grid">
                <section className="customer-settings-card">
                    <div className="customer-settings-card-heading">
                        <div className="customer-settings-card-icon">
                            <UserRound size={21} />
                        </div>

                        <div>
                            <h2>Account Information</h2>
                            <p>Your registered customer account details.</p>
                        </div>
                    </div>

                    <div className="customer-settings-user">
                        <div className="customer-settings-avatar">
                            <UserRound size={30} />
                        </div>

                        <div>
                            <h3>{user?.name || "Customer"}</h3>
                            <span>Registered Customer</span>
                        </div>
                    </div>

                    <div className="customer-settings-info-list">
                        <div className="customer-settings-info-item">
                            <div className="customer-settings-info-icon">
                                <Mail size={17} />
                            </div>

                            <div>
                                <span>Email Address</span>
                                <strong>{user?.email || "Not available"}</strong>
                            </div>
                        </div>

                        <div className="customer-settings-info-item">
                            <div className="customer-settings-info-icon">
                                <Phone size={17} />
                            </div>

                            <div>
                                <span>Phone Number</span>
                                <strong>{user?.phone || "Not available"}</strong>
                            </div>
                        </div>

                        <div className="customer-settings-info-item">
                            <div className="customer-settings-info-icon">
                                <ShieldCheck size={17} />
                            </div>

                            <div>
                                <span>Account Status</span>
                                <strong className="customer-settings-status">
                                    <span></span>
                                    {getStatus(user?.accountStatus)}
                                </strong>
                            </div>
                        </div>
                    </div>

                    <div className="customer-settings-profile-note">
                        <div className="customer-settings-note-icon">
                            <Settings size={18} />
                        </div>

                        <div>
                            <strong>Need to update your details?</strong>
                            <p>
                                You can edit your personal information from your profile page.
                            </p>

                            <Link to="/customer/profile">
                                Go to My Profile
                                <ArrowRight size={15} />
                            </Link>
                        </div>
                    </div>
                </section>

                <section className="customer-settings-card">
                    <div className="customer-settings-card-heading">
                        <div className="customer-settings-card-icon security">
                            <LockKeyhole size={21} />
                        </div>

                        <div>
                            <h2>Change Password</h2>
                            <p>Update your password to protect your account.</p>
                        </div>
                    </div>

                    <form
                        className="customer-settings-password-form"
                        onSubmit={handlePasswordSubmit}
                    >
                        <div className="customer-settings-field">
                            <label htmlFor="currentPassword">
                                Current Password
                            </label>

                            <div className="customer-settings-password-input">
                                <KeyRound size={17} />

                                <input
                                    id="currentPassword"
                                    type={showPasswords.current ? "text" : "password"}
                                    name="currentPassword"
                                    value={passwordData.currentPassword}
                                    onChange={handlePasswordChange}
                                    placeholder="Enter current password"
                                    autoComplete="current-password"
                                />

                                <button
                                    type="button"
                                    onClick={() => togglePassword("current")}
                                    aria-label="Toggle current password visibility"
                                >
                                    {showPasswords.current ? (
                                        <EyeOff size={18} />
                                    ) : (
                                        <Eye size={18} />
                                    )}
                                </button>
                            </div>
                        </div>

                        <div className="customer-settings-field">
                            <label htmlFor="newPassword">
                                New Password
                            </label>

                            <div className="customer-settings-password-input">
                                <KeyRound size={17} />

                                <input
                                    id="newPassword"
                                    type={showPasswords.new ? "text" : "password"}
                                    name="newPassword"
                                    value={passwordData.newPassword}
                                    onChange={handlePasswordChange}
                                    placeholder="Enter new password"
                                    autoComplete="new-password"
                                />

                                <button
                                    type="button"
                                    onClick={() => togglePassword("new")}
                                    aria-label="Toggle new password visibility"
                                >
                                    {showPasswords.new ? (
                                        <EyeOff size={18} />
                                    ) : (
                                        <Eye size={18} />
                                    )}
                                </button>
                            </div>
                        </div>

                        <div className="customer-settings-field">
                            <label htmlFor="confirmPassword">
                                Confirm New Password
                            </label>

                            <div className="customer-settings-password-input">
                                <KeyRound size={17} />

                                <input
                                    id="confirmPassword"
                                    type={showPasswords.confirm ? "text" : "password"}
                                    name="confirmPassword"
                                    value={passwordData.confirmPassword}
                                    onChange={handlePasswordChange}
                                    placeholder="Confirm new password"
                                    autoComplete="new-password"
                                />

                                <button
                                    type="button"
                                    onClick={() => togglePassword("confirm")}
                                    aria-label="Toggle confirm password visibility"
                                >
                                    {showPasswords.confirm ? (
                                        <EyeOff size={18} />
                                    ) : (
                                        <Eye size={18} />
                                    )}
                                </button>
                            </div>
                        </div>

                        <div className="customer-settings-security-tip">
                            <ShieldCheck size={19} />

                            <div>
                                <strong>Password security tip</strong>
                                <p>
                                    Use at least 8 characters and choose a password
                                    that is difficult for others to guess.
                                </p>
                            </div>
                        </div>

                        <button
                            type="submit"
                            className="customer-settings-save-button"
                            disabled={saving}
                        >
                            {saving ? (
                                <>
                                    <RefreshCw size={17} className="customer-settings-spinning" />
                                    Updating Password...
                                </>
                            ) : (
                                <>
                                    <Save size={17} />
                                    Update Password
                                </>
                            )}
                        </button>
                    </form>
                </section>
            </div>
        </div>
    );
}

export default CustomerSettings;

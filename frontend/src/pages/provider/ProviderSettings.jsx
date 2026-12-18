
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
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
    AlertCircle
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import api from "../../services/api";
import "./ProviderSettings.css";

function ProviderSettings() {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [changingPassword, setChangingPassword] = useState(false);

    const [showPasswords, setShowPasswords] = useState({
        current: false,
        new: false,
        confirm: false
    });

    const [passwordData, setPasswordData] = useState({
        currentPassword: "",
        newPassword: "",
        confirmPassword: ""
    });

    const [message, setMessage] = useState({
        type: "",
        text: ""
    });

    const { logout } = useAuth();
    const navigate = useNavigate();

    const fetchSettings = async () => {
        try {
            setLoading(true);
            setMessage({ type: "", text: "" });

            const response = await api.get("/auth/me");
            setUser(response.data.user);

        } catch (error) {
            setMessage({
                type: "error",
                text: error.response?.data?.message ||
                    "Unable to load account settings."
            });
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchSettings();
    }, []);

    const handlePasswordChange = (e) => {
        const { name, value } = e.target;

        setPasswordData((previous) => ({
            ...previous,
            [name]: value
        }));

        setMessage({ type: "", text: "" });
    };

    const togglePasswordVisibility = (field) => {
        setShowPasswords((previous) => ({
            ...previous,
            [field]: !previous[field]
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
                text: "New password must be different from your current password."
            });
            return;
        }

        try {
            setChangingPassword(true);

            const response = await api.patch(
                "/auth/change-password",
                passwordData
            );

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
                text: response.data.message ||
                    "Password changed successfully. Please login again."
            });

            setTimeout(() => {
                logout();
                navigate("/login", { replace: true });
            }, 2000);

        } catch (error) {
            setMessage({
                type: "error",
                text: error.response?.data?.message ||
                    "Unable to change password."
            });
        } finally {
            setChangingPassword(false);
        }
    };

    if (loading) {
        return (
            <div className="provider-settings-loading">
                <RefreshCw className="loading-spinner" size={24} />
                <p>Loading account settings...</p>
            </div>
        );
    }

    return (
        <div className="provider-settings-page">
            <div className="provider-settings-heading">
                <div>
                    <span className="provider-settings-eyebrow">
                        ACCOUNT MANAGEMENT
                    </span>
                    <h1>Settings</h1>
                    <p>
                        Manage your account security and view your account information.
                    </p>
                </div>

                <div className="provider-settings-heading-icon">
                    <Settings size={27} />
                </div>
            </div>

            {message.text && (
                <div className={`provider-settings-message ${message.type}`}>
                    {message.type === "success" ? (
                        <CheckCircle2 size={19} />
                    ) : (
                        <AlertCircle size={19} />
                    )}
                    <span>{message.text}</span>
                </div>
            )}

            <div className="provider-settings-grid">
                <section className="provider-settings-card">
                    <div className="provider-settings-card-heading">
                        <div className="provider-settings-card-icon">
                            <UserRound size={21} />
                        </div>

                        <div>
                            <h2>Account Information</h2>
                            <p>Your registered account details</p>
                        </div>
                    </div>

                    {user ? (
                        <div className="provider-settings-account">
                            <div className="provider-settings-avatar">
                                {user.name?.charAt(0)?.toUpperCase() || "P"}
                            </div>

                            <div className="provider-settings-account-name">
                                <h3>{user.name}</h3>
                                <span>Service Provider</span>
                            </div>

                            <div className="provider-settings-info-list">
                                <div className="provider-settings-info-item">
                                    <Mail size={18} />
                                    <div>
                                        <span>Email Address</span>
                                        <strong>{user.email}</strong>
                                    </div>
                                </div>

                                <div className="provider-settings-info-item">
                                    <Phone size={18} />
                                    <div>
                                        <span>Phone Number</span>
                                        <strong>{user.phone}</strong>
                                    </div>
                                </div>

                                <div className="provider-settings-info-item">
                                    <ShieldCheck size={18} />
                                    <div>
                                        <span>Account Status</span>
                                        <strong className={`provider-settings-status ${user.accountStatus}`}>
                                            {user.accountStatus?.replace("_", " ") || "Unknown"}
                                        </strong>
                                    </div>
                                </div>
                            </div>

                            <p className="provider-settings-note">
                                To update your personal information, visit the My Profile page.
                            </p>
                        </div>
                    ) : (
                        <p className="provider-settings-empty">
                            Account information is unavailable.
                        </p>
                    )}
                </section>

                <section className="provider-settings-card">
                    <div className="provider-settings-card-heading">
                        <div className="provider-settings-card-icon">
                            <LockKeyhole size={21} />
                        </div>

                        <div>
                            <h2>Change Password</h2>
                            <p>Keep your account secure with a strong password</p>
                        </div>
                    </div>

                    <form
                        className="provider-settings-password-form"
                        onSubmit={handlePasswordSubmit}
                    >
                        <div className="provider-settings-field">
                            <label htmlFor="currentPassword">
                                Current Password
                            </label>

                            <div className="provider-settings-password-input">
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
                                    onClick={() => togglePasswordVisibility("current")}
                                    aria-label="Toggle current password visibility"
                                >
                                    {showPasswords.current ? (
                                        <EyeOff size={19} />
                                    ) : (
                                        <Eye size={19} />
                                    )}
                                </button>
                            </div>
                        </div>

                        <div className="provider-settings-field">
                            <label htmlFor="newPassword">
                                New Password
                            </label>

                            <div className="provider-settings-password-input">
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
                                    onClick={() => togglePasswordVisibility("new")}
                                    aria-label="Toggle new password visibility"
                                >
                                    {showPasswords.new ? (
                                        <EyeOff size={19} />
                                    ) : (
                                        <Eye size={19} />
                                    )}
                                </button>
                            </div>

                            <small>Use at least 8 characters.</small>
                        </div>

                        <div className="provider-settings-field">
                            <label htmlFor="confirmPassword">
                                Confirm New Password
                            </label>

                            <div className="provider-settings-password-input">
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
                                    onClick={() => togglePasswordVisibility("confirm")}
                                    aria-label="Toggle confirmation password visibility"
                                >
                                    {showPasswords.confirm ? (
                                        <EyeOff size={19} />
                                    ) : (
                                        <Eye size={19} />
                                    )}
                                </button>
                            </div>
                        </div>

                        <div className="provider-settings-security-tip">
                            <ShieldCheck size={19} />
                            <p>
                                Never share your password with anyone. Use a unique password
                                for your provider account.
                            </p>
                        </div>

                        <button
                            type="submit"
                            className="provider-settings-save-button"
                            disabled={changingPassword}
                        >
                            {changingPassword ? (
                                <>
                                    <RefreshCw size={18} className="loading-spinner" />
                                    Updating Password...
                                </>
                            ) : (
                                <>
                                    <Save size={18} />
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

export default ProviderSettings;

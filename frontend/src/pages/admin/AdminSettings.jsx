
import { useEffect, useState } from "react";
import {
    UserRound,
    Mail,
    Phone,
    ShieldCheck,
    LockKeyhole,
    Eye,
    EyeOff,
    Save,
    RefreshCw,
    AlertCircle,
    CheckCircle2
} from "lucide-react";

import api from "../../services/api";
import "./AdminSettings.css";

function AdminSettings() {
    const [profile, setProfile] = useState({
        name: "",
        email: "",
        phone: ""
    });

    const [passwordData, setPasswordData] = useState({
        currentPassword: "",
        newPassword: "",
        confirmPassword: ""
    });

    const [loading, setLoading] = useState(true);
    const [savingProfile, setSavingProfile] = useState(false);
    const [changingPassword, setChangingPassword] = useState(false);

    const [showCurrentPassword, setShowCurrentPassword] = useState(false);
    const [showNewPassword, setShowNewPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    const [profileMessage, setProfileMessage] = useState({
        type: "",
        text: ""
    });

    const [passwordMessage, setPasswordMessage] = useState({
        type: "",
        text: ""
    });

    const [error, setError] = useState("");

    const fetchProfile = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await api.get("/auth/me");

            const user = response.data.user;

            setProfile({
                name: user.name || "",
                email: user.email || "",
                phone: user.phone || ""
            });
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Failed to load administrator profile."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchProfile();
    }, []);

    const handleProfileChange = (e) => {
        const { name, value } = e.target;

        setProfile((previous) => ({
            ...previous,
            [name]: value
        }));

        setProfileMessage({
            type: "",
            text: ""
        });
    };

    const handlePasswordChange = (e) => {
        const { name, value } = e.target;

        setPasswordData((previous) => ({
            ...previous,
            [name]: value
        }));

        setPasswordMessage({
            type: "",
            text: ""
        });
    };

    const handleUpdateProfile = async (e) => {
        e.preventDefault();

        try {
            setSavingProfile(true);
            setProfileMessage({
                type: "",
                text: ""
            });

            const response = await api.patch("/auth/profile", profile);

            const updatedUser = response.data.user;

            setProfile({
                name: updatedUser.name,
                email: updatedUser.email,
                phone: updatedUser.phone
            });

            const storedUser = localStorage.getItem("vehicleAssistUser");

            if (storedUser) {
                const parsedUser = JSON.parse(storedUser);

                localStorage.setItem(
                    "vehicleAssistUser",
                    JSON.stringify({
                        ...parsedUser,
                        ...updatedUser
                    })
                );
            }

            setProfileMessage({
                type: "success",
                text: response.data.message || "Profile updated successfully."
            });

        } catch (err) {
            setProfileMessage({
                type: "error",
                text:
                    err.response?.data?.message ||
                    "Failed to update profile."
            });
        } finally {
            setSavingProfile(false);
        }
    };

    const handleChangePassword = async (e) => {
        e.preventDefault();

        if (passwordData.newPassword !== passwordData.confirmPassword) {
            setPasswordMessage({
                type: "error",
                text: "New password and confirm password do not match."
            });
            return;
        }

        try {
            setChangingPassword(true);

            setPasswordMessage({
                type: "",
                text: ""
            });

            const response = await api.patch(
                "/auth/change-password",
                passwordData
            );

            setPasswordMessage({
                type: "success",
                text:
                    response.data.message ||
                    "Password changed successfully. Please login again."
            });

            setPasswordData({
                currentPassword: "",
                newPassword: "",
                confirmPassword: ""
            });

        } catch (err) {
            setPasswordMessage({
                type: "error",
                text:
                    err.response?.data?.message ||
                    "Failed to change password."
            });
        } finally {
            setChangingPassword(false);
        }
    };

    if (loading) {
        return (
            <div className="admin-settings-loading">
                <div className="settings-spinner" />
                <p>Loading account settings...</p>
            </div>
        );
    }

    return (
        <div className="admin-settings-page">
            <div className="settings-page-header">
                <div>
                    <span className="settings-eyebrow">
                        ACCOUNT MANAGEMENT
                    </span>

                    <h1>Settings</h1>

                    <p>
                        Manage your administrator profile and account security.
                    </p>
                </div>

                <button
                    type="button"
                    className="settings-refresh-button"
                    onClick={fetchProfile}
                    disabled={loading}
                >
                    <RefreshCw size={17} />
                    Refresh
                </button>
            </div>

            {error && (
                <div className="settings-message settings-error">
                    <AlertCircle size={18} />
                    {error}
                </div>
            )}

            <div className="settings-layout">
                <div className="settings-profile-overview">
                    <div className="settings-avatar">
                        <UserRound size={34} />
                    </div>

                    <h2>{profile.name || "Administrator"}</h2>

                    <p>{profile.email}</p>

                    <span className="settings-admin-badge">
                        <ShieldCheck size={15} />
                        Administrator
                    </span>

                    <div className="settings-overview-divider" />

                    <div className="settings-overview-item">
                        <Mail size={17} />
                        <span>{profile.email}</span>
                    </div>

                    <div className="settings-overview-item">
                        <Phone size={17} />
                        <span>{profile.phone}</span>
                    </div>
                </div>

                <div className="settings-main-content">
                    <section className="settings-section">
                        <div className="settings-section-heading">
                            <div className="settings-section-icon">
                                <UserRound size={20} />
                            </div>

                            <div>
                                <h2>Personal Information</h2>
                                <p>Update your administrator account details.</p>
                            </div>
                        </div>

                        {profileMessage.text && (
                            <div
                                className={`settings-message ${
                                    profileMessage.type === "success"
                                        ? "settings-success"
                                        : "settings-error"
                                }`}
                            >
                                {profileMessage.type === "success" ? (
                                    <CheckCircle2 size={18} />
                                ) : (
                                    <AlertCircle size={18} />
                                )}

                                {profileMessage.text}
                            </div>
                        )}

                        <form onSubmit={handleUpdateProfile}>
                            <div className="settings-form-grid">
                                <div className="settings-form-group">
                                    <label htmlFor="admin-name">
                                        Full Name
                                    </label>

                                    <div className="settings-input-wrapper">
                                        <UserRound size={17} />

                                        <input
                                            id="admin-name"
                                            type="text"
                                            name="name"
                                            value={profile.name}
                                            onChange={handleProfileChange}
                                            placeholder="Enter your full name"
                                            minLength={2}
                                            required
                                        />
                                    </div>
                                </div>

                                <div className="settings-form-group">
                                    <label htmlFor="admin-email">
                                        Email Address
                                    </label>

                                    <div className="settings-input-wrapper">
                                        <Mail size={17} />

                                        <input
                                            id="admin-email"
                                            type="email"
                                            name="email"
                                            value={profile.email}
                                            onChange={handleProfileChange}
                                            placeholder="Enter your email"
                                            required
                                        />
                                    </div>
                                </div>

                                <div className="settings-form-group">
                                    <label htmlFor="admin-phone">
                                        Phone Number
                                    </label>

                                    <div className="settings-input-wrapper">
                                        <Phone size={17} />

                                        <input
                                            id="admin-phone"
                                            type="tel"
                                            name="phone"
                                            value={profile.phone}
                                            onChange={handleProfileChange}
                                            placeholder="Enter your phone number"
                                            required
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className="settings-form-footer">
                                <button
                                    type="submit"
                                    className="settings-save-button"
                                    disabled={savingProfile}
                                >
                                    <Save size={17} />
                                    {savingProfile
                                        ? "Saving..."
                                        : "Save Changes"}
                                </button>
                            </div>
                        </form>
                    </section>

                    <section className="settings-section">
                        <div className="settings-section-heading">
                            <div className="settings-section-icon security-icon">
                                <LockKeyhole size={20} />
                            </div>

                            <div>
                                <h2>Change Password</h2>
                                <p>
                                    Keep your administrator account secure
                                    with a strong password.
                                </p>
                            </div>
                        </div>

                        {passwordMessage.text && (
                            <div
                                className={`settings-message ${
                                    passwordMessage.type === "success"
                                        ? "settings-success"
                                        : "settings-error"
                                }`}
                            >
                                {passwordMessage.type === "success" ? (
                                    <CheckCircle2 size={18} />
                                ) : (
                                    <AlertCircle size={18} />
                                )}

                                {passwordMessage.text}
                            </div>
                        )}

                        <form onSubmit={handleChangePassword}>
                            <div className="settings-password-fields">
                                <div className="settings-form-group">
                                    <label htmlFor="current-password">
                                        Current Password
                                    </label>

                                    <div className="settings-input-wrapper">
                                        <LockKeyhole size={17} />

                                        <input
                                            id="current-password"
                                            type={
                                                showCurrentPassword
                                                    ? "text"
                                                    : "password"
                                            }
                                            name="currentPassword"
                                            value={passwordData.currentPassword}
                                            onChange={handlePasswordChange}
                                            placeholder="Enter current password"
                                            autoComplete="current-password"
                                            required
                                        />

                                        <button
                                            type="button"
                                            className="password-visibility-button"
                                            onClick={() =>
                                                setShowCurrentPassword(!showCurrentPassword)
                                            }
                                            aria-label="Toggle current password visibility"
                                        >
                                            {showCurrentPassword ? (
                                                <EyeOff size={17} />
                                            ) : (
                                                <Eye size={17} />
                                            )}
                                        </button>
                                    </div>
                                </div>

                                <div className="settings-form-group">
                                    <label htmlFor="new-password">
                                        New Password
                                    </label>

                                    <div className="settings-input-wrapper">
                                        <LockKeyhole size={17} />

                                        <input
                                            id="new-password"
                                            type={
                                                showNewPassword
                                                    ? "text"
                                                    : "password"
                                            }
                                            name="newPassword"
                                            value={passwordData.newPassword}
                                            onChange={handlePasswordChange}
                                            placeholder="Enter new password"
                                            minLength={8}
                                            autoComplete="new-password"
                                            required
                                        />

                                        <button
                                            type="button"
                                            className="password-visibility-button"
                                            onClick={() =>
                                                setShowNewPassword(!showNewPassword)
                                            }
                                            aria-label="Toggle new password visibility"
                                        >
                                            {showNewPassword ? (
                                                <EyeOff size={17} />
                                            ) : (
                                                <Eye size={17} />
                                            )}
                                        </button>
                                    </div>

                                    <span className="settings-field-hint">
                                        Minimum 8 characters.
                                    </span>
                                </div>

                                <div className="settings-form-group">
                                    <label htmlFor="confirm-password">
                                        Confirm New Password
                                    </label>

                                    <div className="settings-input-wrapper">
                                        <LockKeyhole size={17} />

                                        <input
                                            id="confirm-password"
                                            type={
                                                showConfirmPassword
                                                    ? "text"
                                                    : "password"
                                            }
                                            name="confirmPassword"
                                            value={passwordData.confirmPassword}
                                            onChange={handlePasswordChange}
                                            placeholder="Confirm new password"
                                            autoComplete="new-password"
                                            required
                                        />

                                        <button
                                            type="button"
                                            className="password-visibility-button"
                                            onClick={() =>
                                                setShowConfirmPassword(!showConfirmPassword)
                                            }
                                            aria-label="Toggle confirm password visibility"
                                        >
                                            {showConfirmPassword ? (
                                                <EyeOff size={17} />
                                            ) : (
                                                <Eye size={17} />
                                            )}
                                        </button>
                                    </div>
                                </div>
                            </div>

                            <div className="settings-form-footer">
                                <button
                                    type="submit"
                                    className="settings-save-button"
                                    disabled={changingPassword}
                                >
                                    <LockKeyhole size={17} />
                                    {changingPassword
                                        ? "Updating..."
                                        : "Update Password"}
                                </button>
                            </div>
                        </form>
                    </section>
                </div>
            </div>
        </div>
    );
}

export default AdminSettings;

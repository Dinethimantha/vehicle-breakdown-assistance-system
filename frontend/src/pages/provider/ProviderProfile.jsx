
import { useEffect, useState } from "react";
import {
    UserRound,
    Mail,
    Phone,
    LockKeyhole,
    Building2,
    MapPin,
    ShieldCheck,
    RefreshCw,
    Save,
    Eye,
    EyeOff,
    CheckCircle2,
    AlertCircle,
    Star,
    Clock3,
    Wrench
} from "lucide-react";

import api from "../../services/api";
import "./ProviderProfile.css";

function ProviderProfile() {
    const [profile, setProfile] = useState(null);
    const [business, setBusiness] = useState(null);

    const [profileForm, setProfileForm] = useState({
        name: "",
        email: "",
        phone: ""
    });

    const [passwordForm, setPasswordForm] = useState({
        currentPassword: "",
        newPassword: "",
        confirmPassword: ""
    });

    const [showPasswords, setShowPasswords] = useState({
        current: false,
        new: false,
        confirm: false
    });

    const [loading, setLoading] = useState(true);
    const [savingProfile, setSavingProfile] = useState(false);
    const [changingPassword, setChangingPassword] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const fetchProfile = async () => {
        try {
            setLoading(true);
            setError("");

            const [userResponse, businessResponse] = await Promise.all([
                api.get("/auth/me"),
                api.get("/providers/profile")
            ]);

            const user = userResponse.data.user;
            const provider =
                businessResponse.data.provider ||
                businessResponse.data.profile;

            setProfile(user);
            setBusiness(provider);

            setProfileForm({
                name: user.name || "",
                email: user.email || "",
                phone: user.phone || ""
            });
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to load your profile information."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchProfile();
    }, []);

    const handleProfileChange = (event) => {
        const { name, value } = event.target;

        setProfileForm((previous) => ({
            ...previous,
            [name]: value
        }));
    };

    const handlePasswordChange = (event) => {
        const { name, value } = event.target;

        setPasswordForm((previous) => ({
            ...previous,
            [name]: value
        }));
    };

    const handleProfileSubmit = async (event) => {
        event.preventDefault();

        setError("");
        setSuccess("");

        try {
            setSavingProfile(true);

            const response = await api.patch("/auth/profile", profileForm);
            const updatedUser = response.data.user;

            setProfile(updatedUser);

            setProfileForm({
                name: updatedUser.name || "",
                email: updatedUser.email || "",
                phone: updatedUser.phone || ""
            });

            const storedUser = JSON.parse(
                localStorage.getItem("vehicleAssistUser") || "{}"
            );

            localStorage.setItem(
                "vehicleAssistUser",
                JSON.stringify({
                    ...storedUser,
                    ...updatedUser
                })
            );

            setSuccess(
                response.data.message ||
                "Profile updated successfully."
            );
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to update your profile."
            );
        } finally {
            setSavingProfile(false);
        }
    };

    const handlePasswordSubmit = async (event) => {
        event.preventDefault();

        setError("");
        setSuccess("");

        if (passwordForm.newPassword.length < 8) {
            setError("New password must contain at least 8 characters.");
            return;
        }

        if (passwordForm.newPassword !== passwordForm.confirmPassword) {
            setError("New password and confirmation password do not match.");
            return;
        }

        try {
            setChangingPassword(true);

            const response = await api.patch(
                "/auth/change-password",
                passwordForm
            );

            setPasswordForm({
                currentPassword: "",
                newPassword: "",
                confirmPassword: ""
            });

            setSuccess(
                response.data.message ||
                "Password changed successfully. Please login again."
            );
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to change your password."
            );
        } finally {
            setChangingPassword(false);
        }
    };

    const togglePasswordVisibility = (field) => {
        setShowPasswords((previous) => ({
            ...previous,
            [field]: !previous[field]
        }));
    };

    const getStatusLabel = (status) => {
        const labels = {
            pending: "Pending Approval",
            approved: "Approved",
            rejected: "Rejected",
            suspended: "Suspended"
        };

        return labels[status] || status || "Unknown";
    };

    const getStatusClass = (status) => {
        const classes = {
            pending: "provider-profile-status-pending",
            approved: "provider-profile-status-approved",
            rejected: "provider-profile-status-rejected",
            suspended: "provider-profile-status-suspended"
        };

        return classes[status] || "";
    };

    const formatLabel = (value) => {
        if (!value) return "Not specified";

        return value
            .replaceAll("_", " ")
            .replace(/\b\w/g, (letter) => letter.toUpperCase());
    };

    if (loading) {
        return (
            <div className="provider-profile-loading">
                <div className="provider-profile-spinner"></div>
                <p>Loading your profile...</p>
            </div>
        );
    }

    return (
        <div className="provider-profile-page">
            <div className="provider-profile-heading">
                <div>
                    <span className="provider-profile-eyebrow">
                        PROVIDER WORKSPACE
                    </span>

                    <h1>My Profile</h1>

                    <p>
                        Manage your account information and security settings.
                    </p>
                </div>

                <button
                    type="button"
                    className="provider-profile-refresh"
                    onClick={fetchProfile}
                    disabled={loading}
                >
                    <RefreshCw size={17} />
                    Refresh
                </button>
            </div>

            {error && (
                <div className="provider-profile-alert profile-alert-error">
                    <AlertCircle size={19} />
                    <span>{error}</span>

                    <button
                        type="button"
                        onClick={() => setError("")}
                    >
                        ×
                    </button>
                </div>
            )}

            {success && (
                <div className="provider-profile-alert profile-alert-success">
                    <CheckCircle2 size={19} />
                    <span>{success}</span>

                    <button
                        type="button"
                        onClick={() => setSuccess("")}
                    >
                        ×
                    </button>
                </div>
            )}

            {profile && (
                <>
                    <section className="provider-profile-overview">
                        <div className="provider-profile-avatar">
                            <UserRound size={34} />
                        </div>

                        <div className="provider-profile-overview-info">
                            <h2>{profile.name}</h2>
                            <p>{profile.email}</p>

                            <span className="provider-profile-role">
                                Service Provider
                            </span>
                        </div>

                        <div className="provider-profile-account-status">
                            <span>Account Status</span>

                            <strong
                                className={getStatusClass(profile.accountStatus)}
                            >
                                {getStatusLabel(profile.accountStatus)}
                            </strong>
                        </div>
                    </section>

                    <section className="provider-profile-section">
                        <div className="provider-profile-section-heading">
                            <div className="provider-profile-section-icon">
                                <UserRound size={21} />
                            </div>

                            <div>
                                <h2>Personal Information</h2>
                                <p>
                                    Update your registered account details.
                                </p>
                            </div>
                        </div>

                        <form onSubmit={handleProfileSubmit}>
                            <div className="provider-profile-form-grid">
                                <div className="provider-profile-field">
                                    <label>Full Name *</label>

                                    <div className="provider-profile-input">
                                        <UserRound size={17} />

                                        <input
                                            type="text"
                                            name="name"
                                            value={profileForm.name}
                                            onChange={handleProfileChange}
                                            placeholder="Enter your full name"
                                            required
                                        />
                                    </div>
                                </div>

                                <div className="provider-profile-field">
                                    <label>Email Address *</label>

                                    <div className="provider-profile-input">
                                        <Mail size={17} />

                                        <input
                                            type="email"
                                            name="email"
                                            value={profileForm.email}
                                            onChange={handleProfileChange}
                                            placeholder="Enter your email"
                                            required
                                        />
                                    </div>
                                </div>

                                <div className="provider-profile-field">
                                    <label>Phone Number *</label>

                                    <div className="provider-profile-input">
                                        <Phone size={17} />

                                        <input
                                            type="tel"
                                            name="phone"
                                            value={profileForm.phone}
                                            onChange={handleProfileChange}
                                            placeholder="Enter your phone number"
                                            required
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className="provider-profile-form-footer">
                                <button
                                    type="submit"
                                    className="provider-profile-save"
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

                    <section className="provider-profile-section">
                        <div className="provider-profile-section-heading">
                            <div className="provider-profile-section-icon">
                                <Building2 size={21} />
                            </div>

                            <div>
                                <h2>Business Profile</h2>
                                <p>
                                    Your registered roadside assistance business information.
                                </p>
                            </div>
                        </div>

                        {business ? (
                            <div className="provider-business-details">
                                <div className="provider-business-main">
                                    <h3>{business.businessName}</h3>

                                    <p>
                                        {business.description ||
                                            "No description provided."}
                                    </p>
                                </div>

                                <div className="provider-business-grid">
                                    <div>
                                        <span>
                                            <Phone size={15} />
                                            Contact Number
                                        </span>

                                        <strong>
                                            {business.contactNumber ||
                                                "Not provided"}
                                        </strong>
                                    </div>

                                    <div>
                                        <span>
                                            <MapPin size={15} />
                                            Business Address
                                        </span>

                                        <strong>
                                            {business.address ||
                                                "Not provided"}
                                        </strong>
                                    </div>

                                    <div>
                                        <span>
                                            <Wrench size={15} />
                                            Service Radius
                                        </span>

                                        <strong>
                                            {business.serviceRadius || 0} km
                                        </strong>
                                    </div>

                                    <div>
                                        <span>
                                            <Star size={15} />
                                            Average Rating
                                        </span>

                                        <strong>
                                            {Number(
                                                business.averageRating || 0
                                            ).toFixed(1)} / 5
                                            {" "}({business.totalReviews || 0} reviews)
                                        </strong>
                                    </div>

                                    <div>
                                        <span>
                                            <Clock3 size={15} />
                                            Operating Hours
                                        </span>

                                        <strong>
                                            {business.operatingHours?.start ||
                                                "08:00"}
                                            {" - "}
                                            {business.operatingHours?.end ||
                                                "18:00"}
                                        </strong>
                                    </div>

                                    <div>
                                        <span>
                                            <ShieldCheck size={15} />
                                            Profile Status
                                        </span>

                                        <strong>
                                            {business.profileCompleted
                                                ? "Completed"
                                                : "Incomplete"}
                                        </strong>
                                    </div>
                                </div>

                                <div className="provider-business-list">
                                    <div>
                                        <h4>Supported Vehicles</h4>

                                        <div className="provider-profile-tags">
                                            {(business.vehicleTypes || []).map(
                                                (item) => (
                                                    <span key={item}>
                                                        {formatLabel(item)}
                                                    </span>
                                                )
                                            )}
                                        </div>
                                    </div>

                                    <div>
                                        <h4>Available Services</h4>

                                        <div className="provider-profile-tags">
                                            {(business.services || []).map(
                                                (item) => (
                                                    <span key={item}>
                                                        {formatLabel(item)}
                                                    </span>
                                                )
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <div className="provider-profile-empty">
                                <Building2 size={25} />
                                <p>
                                    Business profile information is not available.
                                </p>
                            </div>
                        )}
                    </section>

                    <section className="provider-profile-section">
                        <div className="provider-profile-section-heading">
                            <div className="provider-profile-section-icon">
                                <LockKeyhole size={21} />
                            </div>

                            <div>
                                <h2>Change Password</h2>
                                <p>
                                    Use a strong password to protect your account.
                                </p>
                            </div>
                        </div>

                        <form onSubmit={handlePasswordSubmit}>
                            <div className="provider-profile-form-grid">
                                <div className="provider-profile-field">
                                    <label>Current Password *</label>

                                    <div className="provider-profile-input">
                                        <LockKeyhole size={17} />

                                        <input
                                            type={
                                                showPasswords.current
                                                    ? "text"
                                                    : "password"
                                            }
                                            name="currentPassword"
                                            value={passwordForm.currentPassword}
                                            onChange={handlePasswordChange}
                                            placeholder="Enter current password"
                                            autoComplete="current-password"
                                            required
                                        />

                                        <button
                                            type="button"
                                            onClick={() =>
                                                togglePasswordVisibility("current")
                                            }
                                            aria-label="Toggle current password visibility"
                                        >
                                            {showPasswords.current
                                                ? <EyeOff size={17} />
                                                : <Eye size={17} />}
                                        </button>
                                    </div>
                                </div>

                                <div className="provider-profile-field">
                                    <label>New Password *</label>

                                    <div className="provider-profile-input">
                                        <LockKeyhole size={17} />

                                        <input
                                            type={
                                                showPasswords.new
                                                    ? "text"
                                                    : "password"
                                            }
                                            name="newPassword"
                                            value={passwordForm.newPassword}
                                            onChange={handlePasswordChange}
                                            placeholder="Enter new password"
                                            autoComplete="new-password"
                                            minLength="8"
                                            required
                                        />

                                        <button
                                            type="button"
                                            onClick={() =>
                                                togglePasswordVisibility("new")
                                            }
                                            aria-label="Toggle new password visibility"
                                        >
                                            {showPasswords.new
                                                ? <EyeOff size={17} />
                                                : <Eye size={17} />}
                                        </button>
                                    </div>
                                </div>

                                <div className="provider-profile-field">
                                    <label>Confirm New Password *</label>

                                    <div className="provider-profile-input">
                                        <LockKeyhole size={17} />

                                        <input
                                            type={
                                                showPasswords.confirm
                                                    ? "text"
                                                    : "password"
                                            }
                                            name="confirmPassword"
                                            value={passwordForm.confirmPassword}
                                            onChange={handlePasswordChange}
                                            placeholder="Confirm new password"
                                            autoComplete="new-password"
                                            minLength="8"
                                            required
                                        />

                                        <button
                                            type="button"
                                            onClick={() =>
                                                togglePasswordVisibility("confirm")
                                            }
                                            aria-label="Toggle confirm password visibility"
                                        >
                                            {showPasswords.confirm
                                                ? <EyeOff size={17} />
                                                : <Eye size={17} />}
                                        </button>
                                    </div>
                                </div>
                            </div>

                            <div className="provider-profile-form-footer">
                                <button
                                    type="submit"
                                    className="provider-profile-save"
                                    disabled={changingPassword}
                                >
                                    <LockKeyhole size={17} />

                                    {changingPassword
                                        ? "Updating..."
                                        : "Change Password"}
                                </button>
                            </div>
                        </form>
                    </section>
                </>
            )}
        </div>
    );
}

export default ProviderProfile;

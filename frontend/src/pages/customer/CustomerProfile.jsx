
import { useEffect, useState } from "react";
import {
  User,
  Mail,
  Phone,
  ShieldCheck,
  LockKeyhole,
  Eye,
  EyeOff,
  Save,
  RefreshCw,
  UserRound,
  CheckCircle2,
  CalendarDays
} from "lucide-react";
import Swal from "sweetalert2";
import api from "../../services/api";
import "./CustomerProfile.css";

const CustomerProfile = () => {
  const [profile, setProfile] = useState({
    name: "",
    email: "",
    phone: "",
    role: "",
    accountStatus: "",
    isVerified: false
  });

  const [profileLoading, setProfileLoading] = useState(true);
  const [profileSaving, setProfileSaving] = useState(false);
  const [passwordSaving, setPasswordSaving] = useState(false);

  const [passwords, setPasswords] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: ""
  });

  const [showPasswords, setShowPasswords] = useState({
    currentPassword: false,
    newPassword: false,
    confirmPassword: false
  });

  const fetchProfile = async () => {
    try {
      setProfileLoading(true);

      const response = await api.get("/auth/me");
      const user = response.data.user;

      setProfile({
        name: user.name || "",
        email: user.email || "",
        phone: user.phone || "",
        role: user.role || "customer",
        accountStatus: user.accountStatus || "approved",
        isVerified: user.isVerified || false
      });

      localStorage.setItem("vehicleAssistUser", JSON.stringify(user));
    } catch (error) {
      Swal.fire({
        icon: "error",
        title: "Unable to Load Profile",
        text: error.response?.data?.message || "Please try again."
      });
    } finally {
      setProfileLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  const handleProfileChange = (e) => {
    const { name, value } = e.target;

    setProfile((prev) => ({
      ...prev,
      [name]: value
    }));
  };

  const handlePasswordChange = (e) => {
    const { name, value } = e.target;

    setPasswords((prev) => ({
      ...prev,
      [name]: value
    }));
  };

  const togglePasswordVisibility = (field) => {
    setShowPasswords((prev) => ({
      ...prev,
      [field]: !prev[field]
    }));
  };

  const handleProfileSubmit = async (e) => {
    e.preventDefault();

    if (!profile.name.trim() || !profile.email.trim() || !profile.phone.trim()) {
      Swal.fire({
        icon: "warning",
        title: "Missing Information",
        text: "Please fill in all profile fields."
      });
      return;
    }

    try {
      setProfileSaving(true);

      const response = await api.patch("/auth/profile", {
        name: profile.name.trim(),
        email: profile.email.trim(),
        phone: profile.phone.trim()
      });

      const updatedUser = response.data.user;

      setProfile((prev) => ({
        ...prev,
        name: updatedUser.name,
        email: updatedUser.email,
        phone: updatedUser.phone,
        role: updatedUser.role,
        accountStatus: updatedUser.accountStatus,
        isVerified: updatedUser.isVerified
      }));

      localStorage.setItem("vehicleAssistUser", JSON.stringify(updatedUser));

      Swal.fire({
        icon: "success",
        title: "Profile Updated",
        text: response.data.message || "Your profile has been updated successfully.",
        confirmButtonColor: "#18895f"
      });
    } catch (error) {
      Swal.fire({
        icon: "error",
        title: "Update Failed",
        text: error.response?.data?.message || "Failed to update your profile."
      });
    } finally {
      setProfileSaving(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();

    if (
      !passwords.currentPassword ||
      !passwords.newPassword ||
      !passwords.confirmPassword
    ) {
      Swal.fire({
        icon: "warning",
        title: "Missing Information",
        text: "Please complete all password fields."
      });
      return;
    }

    if (passwords.newPassword.length < 8) {
      Swal.fire({
        icon: "warning",
        title: "Weak Password",
        text: "Your new password must contain at least 8 characters."
      });
      return;
    }

    if (passwords.newPassword !== passwords.confirmPassword) {
      Swal.fire({
        icon: "warning",
        title: "Password Mismatch",
        text: "New password and confirm password do not match."
      });
      return;
    }

    try {
      setPasswordSaving(true);

      const response = await api.patch("/auth/change-password", passwords);

      setPasswords({
        currentPassword: "",
        newPassword: "",
        confirmPassword: ""
      });

      Swal.fire({
        icon: "success",
        title: "Password Changed",
        text: response.data.message || "Your password has been changed successfully.",
        confirmButtonColor: "#18895f"
      });
    } catch (error) {
      Swal.fire({
        icon: "error",
        title: "Password Change Failed",
        text: error.response?.data?.message || "Unable to change your password."
      });
    } finally {
      setPasswordSaving(false);
    }
  };

  const getInitials = (name) => {
    return name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join("") || "CU";
  };

  if (profileLoading) {
    return (
      <div className="customer-profile-loading">
        <div className="customer-profile-spinner"></div>
        <p>Loading your profile...</p>
      </div>
    );
  }

  return (
    <div className="customer-profile-page">
      <div className="customer-profile-heading">
        <div>
          <span className="customer-profile-eyebrow">ACCOUNT MANAGEMENT</span>
          <h1>My Profile</h1>
          <p>Manage your personal information and account security.</p>
        </div>

        <button
          type="button"
          className="customer-profile-refresh"
          onClick={fetchProfile}
          disabled={profileLoading}
        >
          <RefreshCw size={17} />
          Refresh
        </button>
      </div>

      <div className="customer-profile-layout">
        <aside className="customer-profile-sidebar">
          <div className="customer-profile-user-card">
            <div className="customer-profile-avatar">
              {getInitials(profile.name)}
            </div>

            <h2>{profile.name || "Customer"}</h2>
            <p>{profile.email}</p>

            <span className="customer-profile-role">
              <UserRound size={14} />
              Customer Account
            </span>

            <div className="customer-profile-status">
              <span className="customer-profile-status-dot"></span>
              {profile.accountStatus || "Active"}
            </div>
          </div>

          <div className="customer-profile-info-card">
            <h3>Account Information</h3>

            <div className="customer-profile-info-item">
              <div className="customer-profile-info-icon">
                <ShieldCheck size={18} />
              </div>
              <div>
                <span>Account Status</span>
                <strong>
                  {profile.accountStatus
                    ? profile.accountStatus.charAt(0).toUpperCase() +
                      profile.accountStatus.slice(1)
                    : "Active"}
                </strong>
              </div>
            </div>

            <div className="customer-profile-info-item">
              <div className="customer-profile-info-icon">
                <CheckCircle2 size={18} />
              </div>
              <div>
                <span>Email Verification</span>
                <strong>{profile.isVerified ? "Verified" : "Not Verified"}</strong>
              </div>
            </div>

            <div className="customer-profile-info-item">
              <div className="customer-profile-info-icon">
                <CalendarDays size={18} />
              </div>
              <div>
                <span>Account Type</span>
                <strong>Customer</strong>
              </div>
            </div>
          </div>
        </aside>

        <div className="customer-profile-content">
          <section className="customer-profile-section">
            <div className="customer-profile-section-heading">
              <div className="customer-profile-section-icon">
                <User size={21} />
              </div>
              <div>
                <h2>Personal Information</h2>
                <p>Update your personal details below.</p>
              </div>
            </div>

            <form onSubmit={handleProfileSubmit}>
              <div className="customer-profile-form-grid">
                <div className="customer-profile-field">
                  <label htmlFor="customer-name">Full Name</label>
                  <div className="customer-profile-input-wrap">
                    <User size={18} />
                    <input
                      id="customer-name"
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

                <div className="customer-profile-field">
                  <label htmlFor="customer-email">Email Address</label>
                  <div className="customer-profile-input-wrap">
                    <Mail size={18} />
                    <input
                      id="customer-email"
                      type="email"
                      name="email"
                      value={profile.email}
                      onChange={handleProfileChange}
                      placeholder="Enter your email address"
                      required
                    />
                  </div>
                </div>

                <div className="customer-profile-field">
                  <label htmlFor="customer-phone">Phone Number</label>
                  <div className="customer-profile-input-wrap">
                    <Phone size={18} />
                    <input
                      id="customer-phone"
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

              <div className="customer-profile-form-actions">
                <button
                  type="submit"
                  className="customer-profile-save-btn"
                  disabled={profileSaving}
                >
                  <Save size={17} />
                  {profileSaving ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </section>

          <section className="customer-profile-section">
            <div className="customer-profile-section-heading">
              <div className="customer-profile-section-icon">
                <LockKeyhole size={21} />
              </div>
              <div>
                <h2>Change Password</h2>
                <p>Keep your account secure with a strong password.</p>
              </div>
            </div>

            <form onSubmit={handlePasswordSubmit}>
              <div className="customer-profile-password-grid">
                {[
                  {
                    name: "currentPassword",
                    label: "Current Password",
                    placeholder: "Enter current password"
                  },
                  {
                    name: "newPassword",
                    label: "New Password",
                    placeholder: "Enter new password"
                  },
                  {
                    name: "confirmPassword",
                    label: "Confirm New Password",
                    placeholder: "Confirm new password"
                  }
                ].map((field) => (
                  <div className="customer-profile-field" key={field.name}>
                    <label htmlFor={field.name}>{field.label}</label>
                    <div className="customer-profile-input-wrap">
                      <LockKeyhole size={18} />
                      <input
                        id={field.name}
                        type={showPasswords[field.name] ? "text" : "password"}
                        name={field.name}
                        value={passwords[field.name]}
                        onChange={handlePasswordChange}
                        placeholder={field.placeholder}
                        required
                        minLength={field.name !== "currentPassword" ? 8 : undefined}
                      />
                      <button
                        type="button"
                        className="customer-profile-password-toggle"
                        onClick={() => togglePasswordVisibility(field.name)}
                        aria-label={
                          showPasswords[field.name]
                            ? "Hide password"
                            : "Show password"
                        }
                      >
                        {showPasswords[field.name] ? (
                          <EyeOff size={18} />
                        ) : (
                          <Eye size={18} />
                        )}
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="customer-profile-password-note">
                <ShieldCheck size={17} />
                Your new password must contain at least 8 characters.
              </div>

              <div className="customer-profile-form-actions">
                <button
                  type="submit"
                  className="customer-profile-save-btn"
                  disabled={passwordSaving}
                >
                  <LockKeyhole size={17} />
                  {passwordSaving ? "Updating..." : "Update Password"}
                </button>
              </div>
            </form>
          </section>
        </div>
      </div>
    </div>
  );
};

export default CustomerProfile;

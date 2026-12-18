
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
    UserRound,
    Mail,
    Phone,
    Lock,
    Eye,
    EyeOff,
    UserPlus,
    ShieldCheck,
    ArrowRight,
    Car,
    CheckCircle2,
    Wrench,
    Clock,
    Headset
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import api from "../../services/api";

function Register() {
    const location = useLocation();
    const navigate = useNavigate();
    const { register, loading } = useAuth();

    const isCustomerRegistration = location.pathname.startsWith("/customer");

    const [formData, setFormData] = useState({
        name: "",
        email: "",
        phone: "",
        password: "",
        confirmPassword: ""
    });

    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        setError("");
        setSuccess("");

        if (
            !formData.name.trim() ||
            !formData.email.trim() ||
            !formData.phone.trim() ||
            !formData.password ||
            !formData.confirmPassword
        ) {
            setError("Please fill in all required fields.");
            return;
        }

        if (formData.password.length < 8) {
            setError("Password must contain at least 8 characters.");
            return;
        }

        if (formData.password !== formData.confirmPassword) {
            setError("Passwords do not match.");
            return;
        }

        try {
            const registrationData = {
                name: formData.name.trim(),
                email: formData.email.trim().toLowerCase(),
                phone: formData.phone.trim(),
                password: formData.password,
                confirmPassword: formData.confirmPassword
            };

            if (isCustomerRegistration) {
                const response = await api.post(
                    "/auth/register/customer",
                    registrationData
                );

                setSuccess(
                    response.data.message ||
                    "Customer account created successfully."
                );
            } else {
                await register(registrationData);

                setSuccess(
                    "Provider registration submitted successfully. Please wait for admin approval."
                );
            }

            setTimeout(() => {
                navigate(
                    isCustomerRegistration
                        ? "/customer/login"
                        : "/login"
                );
            }, 2000);

        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.message ||
                "Registration failed. Please try again."
            );
        }
    };

    return (
        <div className="auth-page register-page">
            <div className="auth-container register-container">

                <div className="auth-intro register-intro">

                    <div className="auth-intro-icon">
                        {isCustomerRegistration ? (
                            <UserPlus size={30} />
                        ) : (
                            <Car size={30} />
                        )}
                    </div>

                    <span className="auth-eyebrow">
                        {isCustomerRegistration
                            ? "WELCOME TO VEHICLE ASSIST"
                            : "JOIN OUR NETWORK"}
                    </span>

                    <h1>
                        {isCustomerRegistration
                            ? "Get Help When You Need It."
                            : "Grow Your Business With Us."}
                    </h1>

                    <p>
                        {isCustomerRegistration
                            ? "Create your account and get access to reliable vehicle breakdown assistance whenever you need it."
                            : "Join our trusted service provider network and connect with customers who need your vehicle assistance services."}
                    </p>

                    <div className="register-benefits">

                        <div>
                            {isCustomerRegistration ? (
                                <CheckCircle2 size={19} />
                            ) : (
                                <Wrench size={19} />
                            )}

                            <span>
                                {isCustomerRegistration
                                    ? "Find trusted vehicle service providers"
                                    : "Reach more customers"}
                            </span>
                        </div>

                        <div>
                            {isCustomerRegistration ? (
                                <Clock size={19} />
                            ) : (
                                <UserRound size={19} />
                            )}

                            <span>
                                {isCustomerRegistration
                                    ? "Request assistance quickly"
                                    : "Manage your service requests"}
                            </span>
                        </div>

                        <div>
                            {isCustomerRegistration ? (
                                <Headset size={19} />
                            ) : (
                                <ShieldCheck size={19} />
                            )}

                            <span>
                                {isCustomerRegistration
                                    ? "Get support whenever needed"
                                    : "Build trust with verified customers"}
                            </span>
                        </div>

                    </div>

                    <div className="auth-security-note">
                        <ShieldCheck size={19} />
                        <span>
                            Secure registration and protected account access.
                        </span>
                    </div>

                </div>

                <div className="auth-form-section register-form-section">

                    <div className="auth-form-heading">
                        <span>
                            {isCustomerRegistration
                                ? "CUSTOMER REGISTRATION"
                                : "PROVIDER REGISTRATION"}
                        </span>

                        <h2>
                            Create Account
                        </h2>

                        <p>
                            Fill in your details to get started.
                        </p>
                    </div>

                    {error && (
                        <div className="auth-error">
                            {error}
                        </div>
                    )}

                    {success && (
                        <div className="auth-success">
                            <CheckCircle2 size={18} />
                            <span>{success}</span>
                        </div>
                    )}

                    <form className="auth-form" onSubmit={handleSubmit}>

                        <div className="auth-field">
                            <label htmlFor="name">Full Name</label>

                            <div className="auth-input-wrapper">
                                <UserRound size={18} />

                                <input
                                    type="text"
                                    id="name"
                                    name="name"
                                    placeholder="Enter your full name"
                                    value={formData.name}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                        </div>

                        <div className="auth-field">
                            <label htmlFor="email">Email Address</label>

                            <div className="auth-input-wrapper">
                                <Mail size={18} />

                                <input
                                    type="email"
                                    id="email"
                                    name="email"
                                    placeholder="Enter your email address"
                                    value={formData.email}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                        </div>

                        <div className="auth-field">
                            <label htmlFor="phone">Phone Number</label>

                            <div className="auth-input-wrapper">
                                <Phone size={18} />

                                <input
                                    type="tel"
                                    id="phone"
                                    name="phone"
                                    placeholder="Enter your phone number"
                                    value={formData.phone}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                        </div>

                        <div className="auth-field">
                            <label htmlFor="password">Password</label>

                            <div className="auth-input-wrapper">
                                <Lock size={18} />

                                <input
                                    type={showPassword ? "text" : "password"}
                                    id="password"
                                    name="password"
                                    placeholder="Create a password"
                                    value={formData.password}
                                    onChange={handleChange}
                                    minLength={8}
                                    required
                                />

                                <button
                                    type="button"
                                    className="auth-password-toggle"
                                    onClick={() =>
                                        setShowPassword(!showPassword)
                                    }
                                    aria-label="Toggle password visibility"
                                >
                                    {showPassword ? (
                                        <EyeOff size={18} />
                                    ) : (
                                        <Eye size={18} />
                                    )}
                                </button>
                            </div>
                        </div>

                        <div className="auth-field">
                            <label htmlFor="confirmPassword">
                                Confirm Password
                            </label>

                            <div className="auth-input-wrapper">
                                <ShieldCheck size={18} />

                                <input
                                    type={
                                        showConfirmPassword
                                            ? "text"
                                            : "password"
                                    }
                                    id="confirmPassword"
                                    name="confirmPassword"
                                    placeholder="Confirm your password"
                                    value={formData.confirmPassword}
                                    onChange={handleChange}
                                    minLength={8}
                                    required
                                />

                                <button
                                    type="button"
                                    className="auth-password-toggle"
                                    onClick={() =>
                                        setShowConfirmPassword(
                                            !showConfirmPassword
                                        )
                                    }
                                    aria-label="Toggle confirm password visibility"
                                >
                                    {showConfirmPassword ? (
                                        <EyeOff size={18} />
                                    ) : (
                                        <Eye size={18} />
                                    )}
                                </button>
                            </div>
                        </div>

                        <button
                            type="submit"
                            className="auth-submit-button"
                            disabled={loading || Boolean(success)}
                        >
                            {loading
                                ? "Creating Account..."
                                : "Create Account"}

                            {!loading && <ArrowRight size={18} />}
                        </button>

                    </form>

                    <div className="auth-bottom-text">
                        Already have an account?{" "}
                        <Link
                            to={
                                isCustomerRegistration
                                    ? "/customer/login"
                                    : "/login"
                            }
                        >
                            Login
                        </Link>

                        {isCustomerRegistration && (
                            <p>
                                Want to continue without an account?{" "}
                                <Link to="/book-assistance">
                                    Book as Guest
                                </Link>
                            </p>
                        )}

                        {!isCustomerRegistration && (
                            <p>
                                Looking for customer registration?{" "}
                                <Link to="/customer/register">
                                    Register as Customer
                                </Link>
                            </p>
                        )}
                    </div>

                </div>

            </div>
        </div>
    );
}

export default Register;

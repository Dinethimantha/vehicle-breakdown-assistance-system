
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
    Eye,
    EyeOff,
    LockKeyhole,
    Mail,
    ArrowRight,
    ShieldCheck,
    UserRound,
    Wrench,
    Settings,
    Sparkles
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import "./Auth.css";

function Login() {
    const [formData, setFormData] = useState({
        email: "",
        password: ""
    });

    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState("");

    const { login, loading } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();

    const isCustomerLogin = location.pathname.startsWith("/customer");
    const expectedRole = isCustomerLogin ? "customer" : null;

    const handleChange = (event) => {
        const { name, value } = event.target;

        setFormData((previous) => ({
            ...previous,
            [name]: value
        }));

        setError("");
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        setError("");

        try {
            const response = await login(formData);
            const user = response.user;

            if (expectedRole && user.role !== expectedRole) {
                setError("Please use a customer account to access Customer Login.");
                return;
            }

            if (user.role === "admin") {
                navigate("/admin/dashboard", { replace: true });
                return;
            }

            if (user.role === "provider") {
                navigate(
                    location.state?.from?.pathname || "/provider/dashboard",
                    { replace: true }
                );
                return;
            }

            if (user.role === "customer") {
                navigate(
                    location.state?.from?.pathname || "/customer/dashboard",
                    { replace: true }
                );
                return;
            }

            setError("Your account does not have permission to access this system.");
        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.message ||
                "Login failed. Please try again."
            );
        }
    };

    return (
        <div className="auth-page">
            <div className="auth-container">
                <div className="auth-intro">
                    <div className="auth-intro-content">
                        <div className="auth-intro-icon">
                            {isCustomerLogin ? (
                                <UserRound size={34} />
                            ) : (
                                <ShieldCheck size={34} />
                            )}
                        </div>

                        <span className="auth-eyebrow">
                            {isCustomerLogin
                                ? "CUSTOMER PORTAL"
                                : "PROVIDER & ADMIN PORTAL"}
                        </span>

                        <h1>Welcome Back!</h1>

                        <p>
                            {isCustomerLogin
                                ? "Sign in to manage your bookings, track roadside assistance and review your service history."
                                : "Sign in to manage your services, respond to assistance requests and help customers get back on the road."
                            }
                        </p>
                    </div>

                    <div className="auth-garage-scene">
                        <div className="garage-scene-glow"></div>

                        <div className="garage-scene-label">
                            <span className="garage-live-dot"></span>
                            VEHICLE ASSIST GARAGE
                        </div>

                        <div className="garage-tool-board">
                            <div className="garage-tool">
                                <Wrench size={25} />
                            </div>
                            <div className="garage-tool">
                                <Settings size={25} />
                            </div>
                            <div className="garage-tool">
                                <Wrench size={25} />
                            </div>
                        </div>

                        <div className="garage-light garage-light-one"></div>
                        <div className="garage-light garage-light-two"></div>

                        <div className="garage-car">
                            <div className="garage-car-shadow"></div>

                            <div className="garage-car-roof"></div>

                            <div className="garage-car-body">
                                <div className="garage-car-window"></div>
                                <div className="garage-car-window garage-car-window-two"></div>
                                <div className="garage-car-door-line"></div>
                                <div className="garage-car-headlight"></div>
                                <div className="garage-car-taillight"></div>
                            </div>

                            <div className="garage-car-wheel garage-wheel-one">
                                <span></span>
                            </div>

                            <div className="garage-car-wheel garage-wheel-two">
                                <span></span>
                            </div>
                        </div>

                        <div className="garage-floor-line"></div>

                        <div className="garage-scene-spark garage-spark-one">
                            <Sparkles size={17} />
                        </div>

                        <div className="garage-scene-spark garage-spark-two">
                            <Sparkles size={13} />
                        </div>

                        <div className="garage-service-card">
                            <span className="garage-service-icon">
                                <Wrench size={17} />
                            </span>
                            <div>
                                <strong>Ready to Assist</strong>
                                <small>Professional vehicle support</small>
                            </div>
                            <span className="garage-service-status"></span>
                        </div>
                    </div>

                    <div className="auth-security-note">
                        <LockKeyhole size={18} />
                        <span>
                            Your account is protected with secure authentication.
                        </span>
                    </div>
                </div>

                <div className="auth-form-section">
                    <div className="auth-form-heading">
                        <span>ACCOUNT ACCESS</span>
                        <h2>{isCustomerLogin ? "Customer Sign In" : "Sign In"}</h2>
                        <p>Enter your registered account details below.</p>
                    </div>

                    <form onSubmit={handleSubmit} className="auth-form">
                        <div className="auth-field">
                            <label htmlFor="email">Email Address</label>

                            <div className="auth-input-wrapper">
                                <Mail size={19} />

                                <input
                                    id="email"
                                    type="email"
                                    name="email"
                                    placeholder="Enter your email address"
                                    value={formData.email}
                                    onChange={handleChange}
                                    autoComplete="email"
                                    required
                                />
                            </div>
                        </div>

                        <div className="auth-field">
                            <label htmlFor="password">Password</label>

                            <div className="auth-input-wrapper">
                                <LockKeyhole size={19} />

                                <input
                                    id="password"
                                    type={showPassword ? "text" : "password"}
                                    name="password"
                                    placeholder="Enter your password"
                                    value={formData.password}
                                    onChange={handleChange}
                                    autoComplete="current-password"
                                    required
                                />

                                <button
                                    type="button"
                                    className="auth-password-toggle"
                                    onClick={() => setShowPassword(!showPassword)}
                                    aria-label={showPassword ? "Hide password" : "Show password"}
                                >
                                    {showPassword ? (
                                        <EyeOff size={19} />
                                    ) : (
                                        <Eye size={19} />
                                    )}
                                </button>
                            </div>
                        </div>

                        {error && (
                            <div className="auth-error" role="alert">
                                {error}
                            </div>
                        )}

                        <button
                            type="submit"
                            className="auth-submit-button"
                            disabled={loading}
                        >
                            {loading ? "Signing In..." : "Sign In to Account"}
                            {!loading && <ArrowRight size={19} />}
                        </button>
                    </form>

                    <div className="auth-bottom-text">
                        {isCustomerLogin ? (
                            <>
                                Don't have a customer account?
                                <Link to="/customer/register"> Register Now</Link>
                            </>
                        ) : (
                            <>
                                Don't have a provider account?
                                <Link to="/register"> Register Now</Link>
                            </>
                        )}
                    </div>

                    {isCustomerLogin && (
                        <div className="auth-bottom-text">
                            Need assistance without an account?
                            <Link to="/book-assistance"> Continue as Guest</Link>
                        </div>
                    )}

                    <Link to="/" className="auth-back-home">
                        Back to Home
                    </Link>
                </div>
            </div>
        </div>
    );
}

export default Login;

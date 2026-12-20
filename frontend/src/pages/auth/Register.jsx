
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
    Headset,
    CreditCard,
    FileText,
    Briefcase,
    Settings,
    Sparkles
} from "lucide-react";

import Swal from "sweetalert2";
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
        confirmPassword: "",
        nicNumber: "",
        drivingLicenceNumber: "",
        businessRegistrationNumber: ""
    });

    const [documents, setDocuments] = useState({
        nicDocument: null,
        drivingLicenceDocument: null,
        businessRegistrationDocument: null
    });

    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [error, setError] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
    };

    const handleFileChange = (e) => {
        const { name, files } = e.target;
        const file = files?.[0];

        if (!file) return;

        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "application/pdf"
        ];

        if (!allowedTypes.includes(file.type)) {
            setError("Only JPG, PNG and PDF documents are allowed.");
            e.target.value = "";
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            setError("Each document must be smaller than 5MB.");
            e.target.value = "";
            return;
        }

        setError("");

        setDocuments((previous) => ({
            ...previous,
            [name]: file
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (isSubmitting || loading) return;

        setError("");
        setIsSubmitting(true);

        if (
            !formData.name.trim() ||
            !formData.email.trim() ||
            !formData.phone.trim() ||
            !formData.password ||
            !formData.confirmPassword
        ) {
            setError("Please fill in all required fields.");
            setIsSubmitting(false);
            return;
        }

        if (formData.password.length < 8) {
            setError("Password must contain at least 8 characters.");
            setIsSubmitting(false);
            return;
        }

        if (formData.password !== formData.confirmPassword) {
            setError("Passwords do not match.");
            setIsSubmitting(false);
            return;
        }

        try {
            let successMessage = "";

            if (isCustomerRegistration) {
                const registrationData = {
                    name: formData.name.trim(),
                    email: formData.email.trim().toLowerCase(),
                    phone: formData.phone.trim(),
                    password: formData.password,
                    confirmPassword: formData.confirmPassword
                };

                const response = await api.post(
                    "/auth/register/customer",
                    registrationData
                );

                successMessage =
                    response.data.message ||
                    "Your customer account has been created successfully.";
            } else {
                if (
                    !formData.nicNumber.trim() ||
                    !formData.drivingLicenceNumber.trim()
                ) {
                    setError(
                        "NIC number and Driving Licence number are required."
                    );
                    setIsSubmitting(false);
                    return;
                }

                if (!documents.nicDocument) {
                    setError("Please upload your NIC document.");
                    setIsSubmitting(false);
                    return;
                }

                if (!documents.drivingLicenceDocument) {
                    setError("Please upload your Driving Licence document.");
                    setIsSubmitting(false);
                    return;
                }

                const providerFormData = new FormData();

                providerFormData.append("name", formData.name.trim());
                providerFormData.append(
                    "email",
                    formData.email.trim().toLowerCase()
                );
                providerFormData.append("phone", formData.phone.trim());
                providerFormData.append("password", formData.password);

                providerFormData.append(
                    "nicNumber",
                    formData.nicNumber.trim()
                );

                providerFormData.append(
                    "drivingLicenceNumber",
                    formData.drivingLicenceNumber.trim()
                );

                providerFormData.append(
                    "businessRegistrationNumber",
                    formData.businessRegistrationNumber.trim()
                );

                providerFormData.append(
                    "nicDocument",
                    documents.nicDocument
                );

                providerFormData.append(
                    "drivingLicenceDocument",
                    documents.drivingLicenceDocument
                );

                if (documents.businessRegistrationDocument) {
                    providerFormData.append(
                        "businessRegistrationDocument",
                        documents.businessRegistrationDocument
                    );
                }

                await register(providerFormData);

                successMessage =
                    "Your provider registration has been submitted successfully. Your identity documents are now waiting for admin verification. You will be able to access provider services after verification and account approval.";
            }

            await Swal.fire({
                icon: "success",
                title: isCustomerRegistration
                    ? "Registration Successful!"
                    : "Application Submitted!",
                text: successMessage,
                confirmButtonText: "Continue to Login",
                confirmButtonColor: "#16a085",
                allowOutsideClick: false,
                allowEscapeKey: false
            });

            navigate(
                isCustomerRegistration
                    ? "/customer/login"
                    : "/login",
                { replace: true }
            );

        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.message ||
                "Registration failed. Please try again."
            );
        } finally {
            setIsSubmitting(false);
        }
    };

    const renderFileField = (name, label, required = false) => (
        <div className="auth-field">
            <label htmlFor={name}>
                {label} {required && <span>*</span>}
            </label>

            <div className="auth-input-wrapper">
                <FileText size={18} />

                <input
                    type="file"
                    id={name}
                    name={name}
                    accept=".jpg,.jpeg,.png,.pdf"
                    onChange={handleFileChange}
                    required={required}
                />
            </div>

            <small>JPG, PNG or PDF. Maximum file size: 5MB.</small>

            {documents[name] && (
                <div className="auth-file-selected">
                    <CheckCircle2 size={15} />
                    {documents[name].name}
                </div>
            )}
        </div>
    );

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

                    <div className="auth-garage-scene">

                        <div className="garage-scene-glow"></div>

                        <div className="garage-scene-label">
                            <span className="garage-live-dot"></span>
                            VEHICLE ASSIST GARAGE
                        </div>

                        <div className="garage-light garage-light-one"></div>
                        <div className="garage-light garage-light-two"></div>

                        <div className="garage-tool-board">
                            <div className="garage-tool">
                                <Wrench size={17} />
                            </div>

                            <div className="garage-tool">
                                <Settings size={17} />
                            </div>

                            <div className="garage-tool">
                                <ShieldCheck size={17} />
                            </div>
                        </div>

                        <Sparkles
                            className="garage-scene-spark garage-spark-one"
                            size={17}
                        />

                        <Sparkles
                            className="garage-scene-spark garage-spark-two"
                            size={15}
                        />

                        <div className="garage-car">

                            <div className="garage-car-shadow"></div>

                            <div className="garage-car-roof">
                                <div className="garage-car-window"></div>
                                <div className="garage-car-window garage-car-window-two"></div>
                            </div>

                            <div className="garage-car-body">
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

                        <div className="garage-service-card">
                            <div className="garage-service-icon">
                                <Wrench size={16} />
                            </div>

                            <div>
                                <strong>Vehicle Assistance</strong>
                                <small>Professional Care</small>
                            </div>

                            <span className="garage-service-status"></span>
                        </div>

                    </div>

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

                    {!isCustomerRegistration && (
                        <>
                            <div className="register-trust-card">
                                <div className="register-trust-icon">
                                    <ShieldCheck size={22} />
                                </div>

                                <div>
                                    <h3>Trusted Provider Network</h3>
                                    <p>
                                        Every provider goes through an identity
                                        verification and admin approval process
                                        to help maintain a reliable assistance network.
                                    </p>
                                </div>
                            </div>

                            <div className="register-how-it-works">
                                <h3>How It Works</h3>

                                <div className="register-step">
                                    <span>01</span>

                                    <div>
                                        <h4>Create Your Account</h4>
                                        <p>
                                            Enter your details and upload your
                                            identity documents.
                                        </p>
                                    </div>
                                </div>

                                <div className="register-step">
                                    <span>02</span>

                                    <div>
                                        <h4>Admin Verification</h4>
                                        <p>
                                            Our admin team reviews your
                                            submitted documents.
                                        </p>
                                    </div>
                                </div>

                                <div className="register-step">
                                    <span>03</span>

                                    <div>
                                        <h4>Start Getting Requests</h4>
                                        <p>
                                            Once approved, manage service
                                            requests through your dashboard.
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </>
                    )}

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

                        <h2>Create Account</h2>

                        <p>
                            Fill in your details to get started.
                        </p>
                    </div>

                    {error && (
                        <div className="auth-error">
                            {error}
                        </div>
                    )}

                    <form
                        className="auth-form"
                        onSubmit={handleSubmit}
                        encType="multipart/form-data"
                    >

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

                        {!isCustomerRegistration && (
                            <>
                                <div className="auth-field">
                                    <label htmlFor="nicNumber">
                                        NIC Number
                                    </label>

                                    <div className="auth-input-wrapper">
                                        <CreditCard size={18} />

                                        <input
                                            type="text"
                                            id="nicNumber"
                                            name="nicNumber"
                                            placeholder="Enter your NIC number"
                                            value={formData.nicNumber}
                                            onChange={handleChange}
                                            required
                                        />
                                    </div>
                                </div>

                                <div className="auth-field">
                                    <label htmlFor="drivingLicenceNumber">
                                        Driving Licence Number
                                    </label>

                                    <div className="auth-input-wrapper">
                                        <CreditCard size={18} />

                                        <input
                                            type="text"
                                            id="drivingLicenceNumber"
                                            name="drivingLicenceNumber"
                                            placeholder="Enter your driving licence number"
                                            value={formData.drivingLicenceNumber}
                                            onChange={handleChange}
                                            required
                                        />
                                    </div>
                                </div>

                                <div className="auth-field">
                                    <label htmlFor="businessRegistrationNumber">
                                        Business Registration Number
                                        <span> (Optional)</span>
                                    </label>

                                    <div className="auth-input-wrapper">
                                        <Briefcase size={18} />

                                        <input
                                            type="text"
                                            id="businessRegistrationNumber"
                                            name="businessRegistrationNumber"
                                            placeholder="Enter business registration number"
                                            value={formData.businessRegistrationNumber}
                                            onChange={handleChange}
                                        />
                                    </div>
                                </div>

                                <div className="auth-verification-section">
                                    <div className="auth-verification-heading">
                                        <ShieldCheck size={20} />

                                        <div>
                                            <h3>Identity Verification</h3>
                                            <p>
                                                Upload your documents for admin review.
                                            </p>
                                        </div>
                                    </div>

                                    {renderFileField(
                                        "nicDocument",
                                        "NIC Document",
                                        true
                                    )}

                                    {renderFileField(
                                        "drivingLicenceDocument",
                                        "Driving Licence Document",
                                        true
                                    )}

                                    {renderFileField(
                                        "businessRegistrationDocument",
                                        "Business Registration Document (Optional)"
                                    )}
                                </div>
                            </>
                        )}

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

                        {!isCustomerRegistration && (
                            <p className="auth-verification-notice">
                                Your provider account will be reviewed by an
                                administrator. You can access provider services
                                after identity verification and account approval.
                            </p>
                        )}

                        <button
                            type="submit"
                            className="auth-submit-button"
                            disabled={loading || isSubmitting}
                        >
                            {loading || isSubmitting
                                ? "Creating Account..."
                                : "Create Account"}

                            {!loading && !isSubmitting && (
                                <ArrowRight size={18} />
                            )}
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

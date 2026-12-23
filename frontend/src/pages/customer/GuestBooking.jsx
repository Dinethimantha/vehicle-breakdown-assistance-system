
import { useState } from "react";
import { Link } from "react-router-dom";
import {
    ArrowLeft,
    MapPin,
    User,
    Car,
    Wrench,
    Send,
    ShieldCheck,
    Clock,
    LocateFixed,
    CheckCircle2,
    Star,
    Navigation,
    RefreshCw,
    ArrowRight,
    ArrowLeftRight
} from "lucide-react";
import Swal from "sweetalert2";
import api from "../../services/api";
import "./GuestBooking.css";

const getStoredUser = () => {
    try {
        const user = JSON.parse(
            localStorage.getItem("vehicleAssistUser") || "null"
        );

        const token = localStorage.getItem("vehicleAssistToken");

        if (token && user?.role === "customer") {
            return user;
        }

        return null;
    } catch {
        return null;
    }
};

const vehicleOptions = [
    { value: "car", label: "Car" },
    { value: "van", label: "Van" },
    { value: "bike", label: "Motorcycle" },
    { value: "three_wheeler", label: "Three Wheeler" },
    { value: "lorry", label: "Lorry" },
    { value: "bus", label: "Bus" },
    { value: "other", label: "Other" }
];

const issueOptions = [
    { value: "engine_problem", label: "Engine Problem" },
    { value: "battery_problem", label: "Battery Problem" },
    { value: "flat_tyre", label: "Flat Tyre" },
    { value: "fuel_empty", label: "Out of Fuel" },
    { value: "accident", label: "Accident" },
    { value: "overheating", label: "Engine Overheating" },
    { value: "electrical_problem", label: "Electrical Problem" },
    { value: "brake_problem", label: "Brake Problem" },
    { value: "other", label: "Other" }
];

// Must match the issueServiceMap in bookingController.js
const issueServiceMap = {
    engine_problem: ["engine_repair", "mechanical_repair"],
    battery_problem: ["battery_jump_start"],
    flat_tyre: ["tyre_repair"],
    fuel_empty: ["fuel_delivery"],
    accident: ["towing"],
    overheating: ["engine_repair", "mechanical_repair"],
    electrical_problem: ["electrical_repair"],
    brake_problem: ["mechanical_repair"],
    other: ["other"]
};

const normalizeSupportValue = (value) =>
    String(value || "")
        .trim()
        .toLowerCase()
        .replace(/[\s-]+/g, "_");

const isProviderCompatible = (provider, vehicleType, issue) => {
    const supportedVehicles = Array.isArray(provider?.vehicleTypes)
        ? provider.vehicleTypes
        : [];

    const supportedServices = Array.isArray(provider?.services)
        ? provider.services
        : [];

    const vehicleSupported = supportedVehicles.some(
        (item) =>
            normalizeSupportValue(item) === normalizeSupportValue(vehicleType)
    );

    const requiredServices = issueServiceMap[issue] || [];

    const serviceSupported = supportedServices.some(
        (service) =>
            requiredServices.includes(normalizeSupportValue(service))
    );

    return vehicleSupported && serviceSupported;
};

function GuestBooking() {
    const [loggedInCustomer] = useState(() => getStoredUser());

    const [formData, setFormData] = useState({
        customerName: loggedInCustomer?.name || "",
        customerPhone: loggedInCustomer?.phone || "",
        vehicleType: "",
        vehicleNumber: "",
        breakdownIssue: "",
        issueDescription: "",
        address: ""
    });

    const [coordinates, setCoordinates] = useState(null);
    const [step, setStep] = useState("quick");

    const [locationLoading, setLocationLoading] = useState(false);
    const [searchingProviders, setSearchingProviders] = useState(false);
    const [loading, setLoading] = useState(false);
    const [sendingProvider, setSendingProvider] = useState(false);

    const [providers, setProviders] = useState([]);
    const [selectedProvider, setSelectedProvider] = useState(null);
    const [booking, setBooking] = useState(null);
    const [requestSent, setRequestSent] = useState(false);

    const isRegisteredCustomer = Boolean(loggedInCustomer);

    const selectedVehicle = vehicleOptions.find(
        (item) => item.value === formData.vehicleType
    )?.label;

    const selectedIssue = issueOptions.find(
        (item) => item.value === formData.breakdownIssue
    )?.label;

    const handleChange = (e) => {
        const { name, value } = e.target;

        setFormData((prev) => ({
            ...prev,
            [name]: value
        }));
    };

    const getCurrentLocation = () => {
        if (!navigator.geolocation) {
            Swal.fire({
                icon: "error",
                title: "Location Not Supported",
                text: "Your browser does not support location services.",
                confirmButtonColor: "#087F5B"
            });
            return;
        }

        setLocationLoading(true);

        navigator.geolocation.getCurrentPosition(
            (position) => {
                setCoordinates({
                    latitude: position.coords.latitude,
                    longitude: position.coords.longitude
                });

                setLocationLoading(false);

                Swal.fire({
                    icon: "success",
                    title: "Location Captured",
                    text: "Your current GPS location has been captured successfully.",
                    confirmButtonColor: "#087F5B"
                });
            },
            (error) => {
                setLocationLoading(false);

                let message = "Unable to get your current location.";

                if (error.code === error.PERMISSION_DENIED) {
                    message = "Location permission was denied. Please allow location access in your browser settings.";
                } else if (error.code === error.POSITION_UNAVAILABLE) {
                    message = "Your current location is unavailable. Please try again.";
                } else if (error.code === error.TIMEOUT) {
                    message = "Location request timed out. Please try again.";
                }

                Swal.fire({
                    icon: "warning",
                    title: "Location Required",
                    text: message,
                    confirmButtonColor: "#087F5B"
                });
            },
            {
                enableHighAccuracy: true,
                timeout: 15000,
                maximumAge: 0
            }
        );
    };

    const findNearbyProviders = async () => {
        if (!coordinates) return [];

        setSearchingProviders(true);

        try {
            const response = await api.get("/bookings/nearby-providers", {
                params: {
                    latitude: coordinates.latitude,
                    longitude: coordinates.longitude,
                    vehicleType: formData.vehicleType,
                    issue: formData.breakdownIssue
                }
            });

            const availableProviders = response.data.providers || [];

            const compatibleProviders = availableProviders.filter(
                (provider) =>
                    isProviderCompatible(
                        provider,
                        formData.vehicleType,
                        formData.breakdownIssue
                    )
            );

            const sortedProviders = [...compatibleProviders].sort(
                (a, b) => {
                    const ratingDifference =
                        Number(b.averageRating || 0) -
                        Number(a.averageRating || 0);

                    if (ratingDifference !== 0) {
                        return ratingDifference;
                    }

                    const reviewDifference =
                        Number(b.totalReviews || 0) -
                        Number(a.totalReviews || 0);

                    if (reviewDifference !== 0) {
                        return reviewDifference;
                    }

                    return Number(a.distance || 0) -
                        Number(b.distance || 0);
                }
            );

            setProviders(sortedProviders);

            if (sortedProviders.length === 0) {
                await Swal.fire({
                    icon: "info",
                    title: "No Matching Providers",
                    text: "No available providers were found for your selected vehicle and breakdown issue. You can try again later.",
                    confirmButtonColor: "#087F5B"
                });
            }

            return sortedProviders;
        } catch (error) {
            console.error("Nearby Providers Error:", error);

            setProviders([]);

            await Swal.fire({
                icon: "warning",
                title: "Provider Search Failed",
                text: error.response?.data?.message ||
                    "Unable to load nearby providers. Please try again.",
                confirmButtonColor: "#087F5B"
            });

            return [];
        } finally {
            setSearchingProviders(false);
        }
    };

    const handleFindProviders = async (e) => {
        e.preventDefault();

        if (!coordinates) {
            Swal.fire({
                icon: "warning",
                title: "GPS Location Required",
                text: "Please capture your current GPS location before searching for providers.",
                confirmButtonColor: "#087F5B"
            });
            return;
        }

        if (!formData.vehicleType || !formData.breakdownIssue) {
            Swal.fire({
                icon: "warning",
                title: "Select Your Service",
                text: "Please select your vehicle type and breakdown issue.",
                confirmButtonColor: "#087F5B"
            });
            return;
        }

        setSelectedProvider(null);
        setProviders([]);
        setBooking(null);
        setRequestSent(false);

        setStep("providers");

        await findNearbyProviders();

        document.getElementById("guest-providers-section")
            ?.scrollIntoView({ behavior: "smooth" });
    };

    const handleSelectProvider = (provider) => {
        const compatible = isProviderCompatible(
            provider,
            formData.vehicleType,
            formData.breakdownIssue
        );

        if (!compatible) {
            Swal.fire({
                icon: "warning",
                title: "Provider Not Compatible",
                text: "This provider does not support your selected vehicle type and breakdown issue. Please select another provider.",
                confirmButtonColor: "#087F5B"
            });

            return;
        }

        setSelectedProvider(provider);
        setStep("details");

        document.getElementById("guest-booking-details")
            ?.scrollIntoView({ behavior: "smooth" });
    };

    const handleChangeProvider = () => {
        setStep("providers");

        setTimeout(() => {
            document.getElementById("guest-providers-section")
                ?.scrollIntoView({ behavior: "smooth" });
        }, 100);
    };

    const sendBookingRequest = async (createdBooking) => {
        if (!createdBooking?.id || !selectedProvider) {
            throw new Error("Booking or selected provider information is missing.");
        }

        const endpoint = isRegisteredCustomer
            ? "/bookings/customer/send-request"
            : "/bookings/send-request";

        const requestData = {
            bookingId: createdBooking.id,
            providerId: selectedProvider.id
        };

        if (!isRegisteredCustomer) {
            requestData.phone = formData.customerPhone.trim();
        }

        await api.post(endpoint, requestData);

        setRequestSent(true);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (loading || sendingProvider) return;

        if (!selectedProvider) {
            Swal.fire({
                icon: "warning",
                title: "Select a Provider",
                text: "Please select a service provider before submitting your booking.",
                confirmButtonColor: "#087F5B"
            });
            return;
        }

        const compatible = isProviderCompatible(
            selectedProvider,
            formData.vehicleType,
            formData.breakdownIssue
        );

        if (!compatible) {
            Swal.fire({
                icon: "error",
                title: "Service Compatibility Error",
                text: "The selected provider cannot handle your vehicle type or breakdown issue. Please select another provider.",
                confirmButtonColor: "#087F5B"
            });
            return;
        }

        if (!coordinates) {
            Swal.fire({
                icon: "warning",
                title: "GPS Location Required",
                text: "Please capture your current GPS location.",
                confirmButtonColor: "#087F5B"
            });
            return;
        }

        const phone = formData.customerPhone.trim();

        if (!isRegisteredCustomer && !/^[0-9+\-\s]{7,20}$/.test(phone)) {
            Swal.fire({
                icon: "warning",
                title: "Invalid Phone Number",
                text: "Please enter a valid contact number.",
                confirmButtonColor: "#087F5B"
            });
            return;
        }

        if (!formData.vehicleNumber.trim() || !formData.address.trim()) {
            Swal.fire({
                icon: "warning",
                title: "Missing Information",
                text: "Please enter your vehicle registration number and current location address.",
                confirmButtonColor: "#087F5B"
            });
            return;
        }

        setLoading(true);

        try {
            let createdBooking = booking;

            if (!createdBooking) {
                const bookingData = {
                    vehicle: {
                        type: formData.vehicleType,
                        registrationNumber: formData.vehicleNumber.trim()
                    },
                    breakdown: {
                        issue: formData.breakdownIssue,
                        description: formData.issueDescription.trim()
                    },
                    latitude: coordinates.latitude,
                    longitude: coordinates.longitude,
                    address: formData.address.trim()
                };

                if (!isRegisteredCustomer) {
                    bookingData.customer = {
                        name: formData.customerName.trim(),
                        phone
                    };
                }

                const endpoint = isRegisteredCustomer
                    ? "/bookings/customer"
                    : "/bookings";

                const response = await api.post(endpoint, bookingData);

                createdBooking = response.data.booking;

                if (!createdBooking?.id) {
                    throw new Error(
                        "Booking was created but its ID was not returned."
                    );
                }

                setBooking(createdBooking);
            }

            setSendingProvider(true);

            await sendBookingRequest(createdBooking);

            setStep("success");

            await Swal.fire({
                icon: "success",
                title: "Request Sent Successfully!",
                html: `
                    <p>Your assistance request has been sent to</p>
                    <strong>${selectedProvider.businessName}</strong>
                    <p style="margin-top: 12px;">Booking Number</p>
                    <h3 style="color: #087F5B; margin: 8px 0;">
                        ${createdBooking.bookingNumber}
                    </h3>
                    <p>The provider will review your request and respond shortly.</p>
                `,
                confirmButtonColor: "#087F5B"
            });

        } catch (error) {
            console.error("Booking / Request Error:", error);

            Swal.fire({
                icon: "error",
                title: booking ? "Request Could Not Be Sent" : "Booking Failed",
                text: error.response?.data?.message ||
                    error.message ||
                    "Something went wrong. Please try again.",
                confirmButtonColor: "#087F5B"
            });
        } finally {
            setLoading(false);
            setSendingProvider(false);
        }
    };

    const handleRetryRequest = async () => {
        if (!booking || !selectedProvider || sendingProvider) return;

        const compatible = isProviderCompatible(
            selectedProvider,
            formData.vehicleType,
            formData.breakdownIssue
        );

        if (!compatible) {
            Swal.fire({
                icon: "error",
                title: "Provider Not Compatible",
                text: "This provider does not support your selected vehicle type and breakdown issue.",
                confirmButtonColor: "#087F5B"
            });

            return;
        }

        setSendingProvider(true);

        try {
            await sendBookingRequest(booking);

            setStep("success");

            await Swal.fire({
                icon: "success",
                title: "Request Sent!",
                text: "Your booking request has been sent successfully.",
                confirmButtonColor: "#087F5B"
            });
        } catch (error) {
            console.error("Retry Request Error:", error);

            Swal.fire({
                icon: "error",
                title: "Request Failed",
                text: error.response?.data?.message ||
                    "Unable to send the request. Please try again.",
                confirmButtonColor: "#087F5B"
            });
        } finally {
            setSendingProvider(false);
        }
    };

    const handleRetrySearch = async () => {
        if (!coordinates || searchingProviders) return;
        await findNearbyProviders();
    };

    return (
        <div className="guest-booking-page">
            <div className="guest-booking-container">

                <Link
                    to={isRegisteredCustomer ? "/customer/dashboard" : "/"}
                    className="guest-back-link"
                >
                    <ArrowLeft size={18} />
                    {isRegisteredCustomer ? "Back to Dashboard" : "Back to Home"}
                </Link>

                <div className="guest-booking-heading">
                    <div className="guest-heading-icon">
                        <Wrench size={27} />
                    </div>

                    <span className="guest-eyebrow">
                        QUICK & EASY ASSISTANCE
                    </span>

                    <h1>Find Roadside Assistance</h1>

                    <p>
                        Find a suitable nearby service provider first.
                        Select your preferred provider and then complete your booking.
                    </p>
                </div>

                <div className="guest-booking-steps">
                    <div className={`guest-step ${step === "quick" ? "active" : ""} ${["providers", "details", "success"].includes(step) ? "completed" : ""}`}>
                        <span>1</span>
                        <div>
                            <strong>Find Providers</strong>
                            <small>Location & service</small>
                        </div>
                    </div>

                    <div className={`guest-step ${step === "providers" ? "active" : ""} ${["details", "success"].includes(step) ? "completed" : ""}`}>
                        <span>2</span>
                        <div>
                            <strong>Select Provider</strong>
                            <small>Compare providers</small>
                        </div>
                    </div>

                    <div className={`guest-step ${step === "details" || step === "success" ? "active" : ""} ${step === "success" ? "completed" : ""}`}>
                        <span>3</span>
                        <div>
                            <strong>Booking Details</strong>
                            <small>Submit your request</small>
                        </div>
                    </div>
                </div>

                {step === "quick" && (
                    <div className="guest-booking-content">

                        <div className="guest-booking-info">
                            <div className={`guest-info-card ${isRegisteredCustomer ? "registered-customer-card" : "guest-customer-card"}`}>
                                {isRegisteredCustomer ? (
                                    <CheckCircle2 size={28} />
                                ) : (
                                    <ShieldCheck size={28} />
                                )}

                                <div>
                                    <h3>
                                        {isRegisteredCustomer
                                            ? "Welcome Back!"
                                            : "No Account Needed"}
                                    </h3>

                                    <p>
                                        {isRegisteredCustomer
                                            ? "Your booking will be saved to your registered customer account."
                                            : "Request roadside assistance without creating an account."}
                                    </p>
                                </div>
                            </div>

                            <div className="guest-info-card">
                                <MapPin size={28} />
                                <div>
                                    <h3>Find Nearby Help</h3>
                                    <p>
                                        We use your GPS location to find suitable
                                        service providers near you.
                                    </p>
                                </div>
                            </div>

                            <div className="guest-info-card">
                                <Star size={28} />
                                <div>
                                    <h3>Compare Ratings</h3>
                                    <p>
                                        View provider ratings and customer reviews
                                        before making your selection.
                                    </p>
                                </div>
                            </div>
                        </div>

                        <form
                            className="guest-booking-form"
                            onSubmit={handleFindProviders}
                        >
                            <div className="guest-form-header">
                                <div>
                                    <span className="guest-form-kicker">
                                        STEP 01
                                    </span>
                                    <h2>Find Available Providers</h2>
                                    <p>
                                        Select your vehicle and the issue you are facing.
                                    </p>
                                </div>
                                <span className="guest-required-label">
                                    * Required
                                </span>
                            </div>

                            <div className="guest-form-section">
                                <h3>
                                    <span className="guest-section-icon">
                                        <Car size={18} />
                                    </span>
                                    Your Vehicle
                                </h3>

                                <div className="guest-form-group">
                                    <label>Vehicle Type *</label>
                                    <select
                                        name="vehicleType"
                                        value={formData.vehicleType}
                                        onChange={handleChange}
                                        required
                                    >
                                        <option value="">
                                            Select vehicle type
                                        </option>
                                        {vehicleOptions.map((item) => (
                                            <option
                                                key={item.value}
                                                value={item.value}
                                            >
                                                {item.label}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <div className="guest-form-section">
                                <h3>
                                    <span className="guest-section-icon">
                                        <Wrench size={18} />
                                    </span>
                                    Breakdown Issue
                                </h3>

                                <div className="guest-form-group">
                                    <label>What is the problem? *</label>
                                    <select
                                        name="breakdownIssue"
                                        value={formData.breakdownIssue}
                                        onChange={handleChange}
                                        required
                                    >
                                        <option value="">
                                            Select breakdown issue
                                        </option>
                                        {issueOptions.map((item) => (
                                            <option
                                                key={item.value}
                                                value={item.value}
                                            >
                                                {item.label}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <div className="guest-form-section guest-location-section">
                                <h3>
                                    <span className="guest-section-icon">
                                        <MapPin size={18} />
                                    </span>
                                    Your Current Location
                                </h3>

                                <div className={`guest-location-box ${coordinates ? "location-captured" : ""}`}>
                                    <div className="guest-location-status">
                                        {coordinates ? (
                                            <>
                                                <CheckCircle2 size={22} />
                                                <div>
                                                    <strong>GPS Location Captured</strong>
                                                    <p>
                                                        Latitude: {coordinates.latitude.toFixed(6)}
                                                        <br />
                                                        Longitude: {coordinates.longitude.toFixed(6)}
                                                    </p>
                                                </div>
                                            </>
                                        ) : (
                                            <>
                                                <MapPin size={22} />
                                                <div>
                                                    <strong>GPS Location Required</strong>
                                                    <p>
                                                        Share your current location
                                                        to find nearby service providers.
                                                    </p>
                                                </div>
                                            </>
                                        )}
                                    </div>

                                    <button
                                        type="button"
                                        className="guest-location-btn"
                                        onClick={getCurrentLocation}
                                        disabled={locationLoading}
                                    >
                                        <LocateFixed size={18} />
                                        {locationLoading
                                            ? "Getting Location..."
                                            : coordinates
                                                ? "Update My Location"
                                                : "Get My Current Location"}
                                    </button>
                                </div>
                            </div>

                            <button
                                type="submit"
                                className="guest-submit-btn"
                                disabled={searchingProviders || locationLoading}
                            >
                                {searchingProviders ? (
                                    "Finding Providers..."
                                ) : (
                                    <>
                                        Find Nearby Providers
                                        <ArrowRight size={18} />
                                    </>
                                )}
                            </button>

                            <p className="guest-form-note guest-submit-note">
                                Only providers who support your vehicle type
                                and breakdown issue will be displayed.
                            </p>
                        </form>
                    </div>
                )}

                {step === "providers" && (
                    <section
                        className="guest-providers-section"
                        id="guest-providers-section"
                    >
                        <div className="guest-providers-header">
                            <div>
                                <span className="guest-eyebrow">
                                    STEP 02 · PROVIDER SELECTION
                                </span>
                                <h2>Choose Your Service Provider</h2>
                                <p>
                                    Matching service providers for{" "}
                                    <strong>{selectedVehicle}</strong> ·{" "}
                                    <strong>{selectedIssue}</strong>
                                </p>
                            </div>

                            <button
                                type="button"
                                className="guest-retry-btn"
                                onClick={handleRetrySearch}
                                disabled={searchingProviders}
                            >
                                <RefreshCw size={17} />
                                Refresh
                            </button>
                        </div>

                        <div className="guest-selection-summary">
                            <div>
                                <Car size={17} />
                                <span>{selectedVehicle}</span>
                            </div>
                            <div>
                                <Wrench size={17} />
                                <span>{selectedIssue}</span>
                            </div>
                            <button
                                type="button"
                                onClick={() => setStep("quick")}
                            >
                                Change
                            </button>
                        </div>

                        {searchingProviders ? (
                            <div className="guest-provider-empty">
                                <div className="guest-provider-loader"></div>
                                <h3>Finding Nearby Providers...</h3>
                                <p>
                                    Searching for providers who can handle
                                    your vehicle and breakdown issue.
                                </p>
                            </div>
                        ) : providers.length === 0 ? (
                            <div className="guest-provider-empty">
                                <MapPin size={38} />
                                <h3>No Matching Providers Found</h3>
                                <p>
                                    There are currently no available providers
                                    matching your vehicle and breakdown issue
                                    in your area.
                                </p>
                                <button
                                    type="button"
                                    className="guest-retry-btn"
                                    onClick={handleRetrySearch}
                                >
                                    <RefreshCw size={17} />
                                    Search Again
                                </button>
                            </div>
                        ) : (
                            <>
                                <p className="guest-provider-sort-note">
                                    Providers are displayed by customer rating,
                                    review count and distance.
                                </p>

                                <div className="guest-providers-grid">
                                    {providers.map((provider, index) => (
                                        <article
                                            className="guest-provider-card"
                                            key={provider.id}
                                        >
                                            <div className="guest-provider-card-top">
                                                <div className="guest-provider-icon">
                                                    <Wrench size={24} />
                                                </div>

                                                <div className="guest-provider-rating">
                                                    <Star size={15} />
                                                    {Number(provider.averageRating || 0).toFixed(1)}
                                                    <span>
                                                        ({provider.totalReviews || 0} reviews)
                                                    </span>
                                                </div>
                                            </div>

                                            {index === 0 && (
                                                <span className="guest-provider-top-rated">
                                                    Top Rated
                                                </span>
                                            )}

                                            <h3>{provider.businessName}</h3>

                                            <p className="guest-provider-description">
                                                {provider.description ||
                                                    "Professional roadside assistance provider."}
                                            </p>

                                            <div className="guest-provider-detail">
                                                <MapPin size={16} />
                                                <span>
                                                    {provider.address || "Address not provided"}
                                                </span>
                                            </div>

                                            <div className="guest-provider-detail">
                                                <Navigation size={16} />
                                                <span>
                                                    {provider.distance} km away
                                                </span>
                                            </div>

                                            <div className="guest-provider-detail">
                                                <Car size={16} />
                                                <span>
                                                    {provider.vehicleTypes?.join(", ") ||
                                                        "Vehicle support available"}
                                                </span>
                                            </div>

                                            <div className="guest-provider-detail">
                                                <Wrench size={16} />
                                                <span>
                                                    {provider.services?.join(", ") ||
                                                        "No service details"}
                                                </span>
                                            </div>

                                            <button
                                                type="button"
                                                className="guest-provider-request-btn"
                                                onClick={() => handleSelectProvider(provider)}
                                            >
                                                Select This Provider
                                                <ArrowRight size={16} />
                                            </button>
                                        </article>
                                    ))}
                                </div>
                            </>
                        )}

                        <div className="guest-booking-track-note">
                            <ShieldCheck size={20} />
                            <p>
                                No booking has been created yet. Your booking
                                will only be submitted after selecting a provider
                                and completing your details.
                            </p>
                        </div>
                    </section>
                )}

                {step === "details" && (
                    <section
                        className="guest-booking-details-section"
                        id="guest-booking-details"
                    >
                        <div className="guest-selected-provider">
                            <div className="guest-provider-icon">
                                <Wrench size={24} />
                            </div>

                            <div className="guest-selected-provider-info">
                                <span>YOUR SELECTED PROVIDER</span>
                                <h3>{selectedProvider?.businessName}</h3>
                                <p>
                                    <Star size={14} />
                                    {Number(selectedProvider?.averageRating || 0).toFixed(1)}
                                    {" "}({selectedProvider?.totalReviews || 0} reviews)
                                    {" · "}
                                    {selectedProvider?.distance} km away
                                </p>
                            </div>

                            {!booking && (
                                <button
                                    type="button"
                                    className="guest-change-provider-btn"
                                    onClick={handleChangeProvider}
                                >
                                    <ArrowLeftRight size={16} />
                                    Change
                                </button>
                            )}
                        </div>

                        <form
                            className="guest-booking-form"
                            onSubmit={handleSubmit}
                        >
                            <div className="guest-form-header">
                                <div>
                                    <span className="guest-form-kicker">
                                        STEP 03 · BOOKING DETAILS
                                    </span>
                                    <h2>Complete Your Booking</h2>
                                    <p>
                                        Provide your details to send a request
                                        to your selected service provider.
                                    </p>
                                </div>
                                <span className="guest-required-label">
                                    * Required
                                </span>
                            </div>

                            {booking && !requestSent && (
                                <div className="guest-request-warning">
                                    <Clock size={19} />
                                    <div>
                                        <strong>Booking Created</strong>
                                        <p>
                                            Booking {booking.bookingNumber} has been saved,
                                            but the provider request has not been sent yet.
                                            Use the button below to retry.
                                        </p>
                                    </div>
                                </div>
                            )}

                            <div className="guest-form-section">
                                <h3>
                                    <span className="guest-section-icon">
                                        <User size={18} />
                                    </span>
                                    Customer Details
                                </h3>

                                <div className="guest-form-grid">
                                    <div className="guest-form-group">
                                        <label>Full Name *</label>
                                        <input
                                            type="text"
                                            name="customerName"
                                            placeholder="Enter your full name"
                                            value={formData.customerName}
                                            onChange={handleChange}
                                            maxLength={100}
                                            readOnly={isRegisteredCustomer}
                                            required
                                            disabled={Boolean(booking)}
                                        />
                                    </div>

                                    <div className="guest-form-group">
                                        <label>Mobile Number *</label>
                                        <input
                                            type="tel"
                                            name="customerPhone"
                                            placeholder="07XXXXXXXX"
                                            value={formData.customerPhone}
                                            onChange={handleChange}
                                            maxLength={20}
                                            readOnly={isRegisteredCustomer}
                                            required
                                            disabled={Boolean(booking)}
                                        />
                                    </div>
                                </div>

                                {isRegisteredCustomer && (
                                    <p className="guest-form-note">
                                        Your name and contact number are taken
                                        from your registered customer account.
                                    </p>
                                )}
                            </div>

                            <div className="guest-form-section">
                                <h3>
                                    <span className="guest-section-icon">
                                        <Car size={18} />
                                    </span>
                                    Vehicle Details
                                </h3>

                                <div className="guest-form-grid">
                                    <div className="guest-form-group">
                                        <label>Vehicle Type</label>
                                        <input
                                            value={selectedVehicle || ""}
                                            readOnly
                                        />
                                    </div>

                                    <div className="guest-form-group">
                                        <label>Vehicle Registration Number *</label>
                                        <input
                                            type="text"
                                            name="vehicleNumber"
                                            placeholder="e.g. CAB-1234"
                                            value={formData.vehicleNumber}
                                            onChange={handleChange}
                                            maxLength={20}
                                            required
                                            disabled={Boolean(booking)}
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className="guest-form-section">
                                <h3>
                                    <span className="guest-section-icon">
                                        <Wrench size={18} />
                                    </span>
                                    Breakdown Details
                                </h3>

                                <div className="guest-form-group">
                                    <label>Breakdown Issue</label>
                                    <input
                                        value={selectedIssue || ""}
                                        readOnly
                                    />
                                </div>

                                <div className="guest-form-group">
                                    <label>Describe Your Problem</label>
                                    <textarea
                                        name="issueDescription"
                                        placeholder="Briefly describe your vehicle problem..."
                                        rows="4"
                                        value={formData.issueDescription}
                                        onChange={handleChange}
                                        maxLength={1000}
                                        disabled={Boolean(booking)}
                                    />
                                </div>
                            </div>

                            <div className="guest-form-section guest-location-section">
                                <h3>
                                    <span className="guest-section-icon">
                                        <MapPin size={18} />
                                    </span>
                                    Breakdown Location
                                </h3>

                                <div className="guest-form-group">
                                    <label>Location Address *</label>
                                    <input
                                        type="text"
                                        name="address"
                                        placeholder="Enter your current location or nearby landmark"
                                        value={formData.address}
                                        onChange={handleChange}
                                        required
                                        disabled={Boolean(booking)}
                                    />
                                </div>

                                <div className="guest-location-box location-captured">
                                    <div className="guest-location-status">
                                        <CheckCircle2 size={22} />
                                        <div>
                                            <strong>GPS Location Captured</strong>
                                            <p>
                                                Latitude: {coordinates?.latitude.toFixed(6)}
                                                <br />
                                                Longitude: {coordinates?.longitude.toFixed(6)}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {!requestSent && (
                                <button
                                    type="submit"
                                    className="guest-submit-btn"
                                    disabled={loading || sendingProvider}
                                >
                                    {loading || sendingProvider ? (
                                        "Processing..."
                                    ) : booking ? (
                                        <>
                                            Retry Sending Provider Request
                                            <RefreshCw size={18} />
                                        </>
                                    ) : (
                                        <>
                                            Submit Booking & Send Request
                                            <Send size={18} />
                                        </>
                                    )}
                                </button>
                            )}

                            {requestSent && (
                                <div className="guest-request-sent">
                                    <CheckCircle2 size={20} />
                                    Your booking request has been sent successfully.
                                </div>
                            )}

                            <p className="guest-form-note guest-submit-note">
                                Your booking request will be sent to{" "}
                                <strong>{selectedProvider?.businessName}</strong>.
                            </p>
                        </form>
                    </section>
                )}

                {step === "success" && booking && (
                    <section className="guest-booking-form guest-booking-success">
                        <div className="guest-success-icon">
                            <CheckCircle2 size={42} />
                        </div>

                        <span className="guest-eyebrow">
                            REQUEST SUCCESSFULLY SENT
                        </span>

                        <h2>Your Assistance Request Has Been Sent!</h2>

                        <p>
                            Your request has been sent to{" "}
                            <strong>{selectedProvider?.businessName}</strong>.
                            The provider will review your request and respond shortly.
                        </p>

                        <div className="guest-booking-number">
                            <span>YOUR BOOKING NUMBER</span>
                            <strong>{booking.bookingNumber}</strong>
                        </div>

                        <div className="guest-booking-track-note">
                            <ShieldCheck size={20} />
                            <p>
                                {isRegisteredCustomer
                                    ? "Your booking is saved in your customer account. You can view its status from your dashboard."
                                    : "Keep your booking number and phone number safe. You can use them to track your booking status later."}
                            </p>
                        </div>

                        <Link
                            to={isRegisteredCustomer ? "/customer/dashboard" : "/"}
                            className="guest-submit-btn guest-success-home-btn"
                        >
                            {isRegisteredCustomer
                                ? "Go to Customer Dashboard"
                                : "Back to Home"}
                            <ArrowRight size={18} />
                        </Link>
                    </section>
                )}
            </div>
        </div>
    );
}

export default GuestBooking;

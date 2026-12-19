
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
    RefreshCw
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
    } catch (error) {
        return null;
    }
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
    const [loading, setLoading] = useState(false);
    const [locationLoading, setLocationLoading] = useState(false);
    const [searchingProviders, setSearchingProviders] = useState(false);
    const [sendingProvider, setSendingProvider] = useState("");
    const [booking, setBooking] = useState(null);
    const [providers, setProviders] = useState([]);
    const [selectedProvider, setSelectedProvider] = useState(null);

    const isRegisteredCustomer = Boolean(loggedInCustomer);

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
                text: "Your browser does not support location services."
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

            setProviders(availableProviders);

            if (availableProviders.length === 0) {
                await Swal.fire({
                    icon: "info",
                    title: "No Nearby Providers",
                    text: "No available service providers were found for your vehicle and breakdown issue. You can try again later.",
                    confirmButtonColor: "#087F5B"
                });
            }
        } catch (error) {
            console.error("Nearby Providers Error:", error);

            setProviders([]);

            await Swal.fire({
                icon: "warning",
                title: "Provider Search Failed",
                text: error.response?.data?.message ||
                    "Your booking was saved, but nearby providers could not be loaded.",
                confirmButtonColor: "#087F5B"
            });
        } finally {
            setSearchingProviders(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (loading) return;

        if (!coordinates) {
            Swal.fire({
                icon: "warning",
                title: "GPS Location Required",
                text: "Please capture your current GPS location before submitting your booking.",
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

        setLoading(true);

        try {
            const endpoint = isRegisteredCustomer
                ? "/bookings/customer"
                : "/bookings";

            const response = await api.post(endpoint, bookingData);
            const createdBooking = response.data.booking;

            if (!createdBooking?.id) {
                throw new Error("Booking was created but its ID was not returned.");
            }

            setBooking(createdBooking);

            await Swal.fire({
                icon: "success",
                title: "Booking Submitted!",
                html: `
                    <p>Your roadside assistance request has been saved successfully.</p>
                    <p><strong>Booking Number</strong></p>
                    <h3 style="color: #087F5B; margin: 12px 0;">
                        ${createdBooking.bookingNumber}
                    </h3>
                    <p>Now searching for nearby service providers.</p>
                `,
                confirmButtonText: "Find Providers",
                confirmButtonColor: "#087F5B"
            });

            await findNearbyProviders();

            document.getElementById("guest-providers-section")
                ?.scrollIntoView({ behavior: "smooth" });

        } catch (error) {
            console.error("Booking Submission Error:", error);

            Swal.fire({
                icon: "error",
                title: "Booking Failed",
                text: error.response?.data?.message ||
                    error.message ||
                    "Something went wrong while submitting your booking.",
                confirmButtonColor: "#087F5B"
            });
        } finally {
            setLoading(false);
        }
    };

    const handleSendRequest = async (provider) => {
        if (!booking || sendingProvider || selectedProvider) return;

        const result = await Swal.fire({
            icon: "question",
            title: "Send Booking Request?",
            html: `
                <p>Send your assistance request to</p>
                <strong>${provider.businessName}</strong>
                <p style="margin-top:10px;">Distance: ${provider.distance} km</p>
            `,
            showCancelButton: true,
            confirmButtonText: "Yes, Send Request",
            cancelButtonText: "Cancel",
            confirmButtonColor: "#087F5B"
        });

        if (!result.isConfirmed) return;

        setSendingProvider(provider.id);

        try {
            const endpoint = isRegisteredCustomer
                ? "/bookings/customer/send-request"
                : "/bookings/send-request";

            const requestData = {
                bookingId: booking.id,
                providerId: provider.id
            };

            if (!isRegisteredCustomer) {
                requestData.phone = formData.customerPhone.trim();
            }

            await api.post(endpoint, requestData);

            setSelectedProvider(provider);

            await Swal.fire({
                icon: "success",
                title: "Request Sent!",
                html: `
                    <p>Your request has been sent to</p>
                    <strong>${provider.businessName}</strong>
                    <p style="margin-top:10px;">
                        Booking Number: <strong>${booking.bookingNumber}</strong>
                    </p>
                    <p>The provider will review your request and respond shortly.</p>
                `,
                confirmButtonColor: "#087F5B"
            });

        } catch (error) {
            console.error("Send Provider Request Error:", error);

            Swal.fire({
                icon: "error",
                title: "Request Failed",
                text: error.response?.data?.message ||
                    "Unable to send the booking request. Please try again.",
                confirmButtonColor: "#087F5B"
            });
        } finally {
            setSendingProvider("");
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

                    <h1>Request Roadside Assistance</h1>

                    <p>
                        {isRegisteredCustomer
                            ? "Complete the form below to request vehicle assistance through your customer account."
                            : "Complete the form below to request vehicle assistance. No account or registration is required."}
                    </p>
                </div>

                {!booking && (
                    <div className="guest-booking-content">

                        <div className="guest-booking-info">
                            <div className="guest-info-card">
                                <ShieldCheck size={28} />
                                <div>
                                    <h3>
                                        {isRegisteredCustomer
                                            ? "Registered Customer"
                                            : "No Account Needed"}
                                    </h3>
                                    <p>
                                        {isRegisteredCustomer
                                            ? "Your booking will be saved directly to your customer account."
                                            : "Request assistance without creating an account or signing in."}
                                    </p>
                                </div>
                            </div>

                            <div className="guest-info-card">
                                <MapPin size={28} />
                                <div>
                                    <h3>GPS Location</h3>
                                    <p>
                                        Share your current location so a service
                                        provider can reach you.
                                    </p>
                                </div>
                            </div>

                            <div className="guest-info-card">
                                <Clock size={28} />
                                <div>
                                    <h3>Track Your Request</h3>
                                    <p>
                                        {isRegisteredCustomer
                                            ? "View your booking and track its progress through your customer account."
                                            : "Keep your booking number and contact number to track your request later."}
                                    </p>
                                </div>
                            </div>
                        </div>

                        <form
                            className="guest-booking-form"
                            onSubmit={handleSubmit}
                        >
                            <div className="guest-form-header">
                                <div>
                                    <span className="guest-form-kicker">BOOKING FORM</span>
                                    <h2>Booking Information</h2>
                                    <p>Complete the details below to get roadside assistance.</p>
                                </div>
                                <span className="guest-required-label">* Required</span>
                            </div>

                            <div className="guest-form-section">
                                <h3>
                                    <span className="guest-section-icon"><User size={18} /></span>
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
                                    <span className="guest-section-icon"><Car size={18} /></span>
                                    Vehicle Details
                                </h3>

                                <div className="guest-form-grid">
                                    <div className="guest-form-group">
                                        <label>Vehicle Type *</label>
                                        <select
                                            name="vehicleType"
                                            value={formData.vehicleType}
                                            onChange={handleChange}
                                            required
                                        >
                                            <option value="">Select vehicle type</option>
                                            <option value="car">Car</option>
                                            <option value="van">Van</option>
                                            <option value="bike">Motorcycle</option>
                                            <option value="three_wheeler">Three Wheeler</option>
                                            <option value="lorry">Lorry</option>
                                            <option value="bus">Bus</option>
                                            <option value="other">Other</option>
                                        </select>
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
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className="guest-form-section">
                                <h3>
                                    <span className="guest-section-icon"><Wrench size={18} /></span>
                                    Breakdown Details
                                </h3>

                                <div className="guest-form-group">
                                    <label>Breakdown Issue *</label>
                                    <select
                                        name="breakdownIssue"
                                        value={formData.breakdownIssue}
                                        onChange={handleChange}
                                        required
                                    >
                                        <option value="">Select breakdown issue</option>
                                        <option value="engine_problem">Engine Problem</option>
                                        <option value="battery_problem">Battery Problem</option>
                                        <option value="flat_tyre">Flat Tyre</option>
                                        <option value="fuel_empty">Out of Fuel</option>
                                        <option value="accident">Accident</option>
                                        <option value="overheating">Engine Overheating</option>
                                        <option value="electrical_problem">Electrical Problem</option>
                                        <option value="brake_problem">Brake Problem</option>
                                        <option value="other">Other</option>
                                    </select>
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
                                    />
                                </div>
                            </div>

                            <div className="guest-form-section guest-location-section">
                                <h3>
                                    <span className="guest-section-icon"><MapPin size={18} /></span>
                                    Current Location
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
                                    />
                                </div>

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
                                                    <strong>GPS Location Not Captured</strong>
                                                    <p>
                                                        Capture your current location
                                                        to continue with your booking.
                                                    </p>
                                                </div>
                                            </>
                                        )}
                                    </div>

                                    <button
                                        type="button"
                                        className="guest-location-btn"
                                        onClick={getCurrentLocation}
                                        disabled={locationLoading || loading}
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
                                disabled={loading || locationLoading}
                            >
                                {loading ? (
                                    "Submitting Request..."
                                ) : (
                                    <>
                                        Submit Assistance Request
                                        <Send size={18} />
                                    </>
                                )}
                            </button>

                            <p className="guest-form-note guest-submit-note">
                                By submitting this request, you agree to be contacted
                                regarding your assistance request.
                            </p>
                        </form>
                    </div>
                )}

                {booking && (
                    <section
                        className="guest-providers-section"
                        id="guest-providers-section"
                    >
                        <div className="guest-providers-header">
                            <div>
                                <span className="guest-eyebrow">
                                    BOOKING CONFIRMED
                                </span>
                                <h2>Choose a Nearby Service Provider</h2>
                                <p>
                                    Booking Number: <strong>{booking.bookingNumber}</strong>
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

                        {searchingProviders ? (
                            <div className="guest-provider-empty">
                                <div className="guest-provider-loader"></div>
                                <h3>Finding Nearby Providers...</h3>
                                <p>Please wait while we search for available service providers.</p>
                            </div>
                        ) : providers.length === 0 ? (
                            <div className="guest-provider-empty">
                                <MapPin size={38} />
                                <h3>No Nearby Providers Found</h3>
                                <p>
                                    There are currently no available providers matching
                                    your vehicle and breakdown issue.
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
                            <div className="guest-providers-grid">
                                {providers.map((provider) => (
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
                                                <span>({provider.totalReviews || 0})</span>
                                            </div>
                                        </div>

                                        <h3>{provider.businessName}</h3>

                                        <p className="guest-provider-description">
                                            {provider.description ||
                                                "Professional roadside assistance provider."}
                                        </p>

                                        <div className="guest-provider-detail">
                                            <MapPin size={16} />
                                            <span>{provider.address || "Address not provided"}</span>
                                        </div>

                                        <div className="guest-provider-detail">
                                            <Navigation size={16} />
                                            <span>{provider.distance} km away</span>
                                        </div>

                                        <div className="guest-provider-detail">
                                            <Car size={16} />
                                            <span>
                                                {provider.vehicleTypes?.join(", ") || "Vehicle support available"}
                                            </span>
                                        </div>

                                        {selectedProvider?.id === provider.id ? (
                                            <div className="guest-request-sent">
                                                <CheckCircle2 size={18} />
                                                Request Sent
                                            </div>
                                        ) : (
                                            <button
                                                type="button"
                                                className="guest-provider-request-btn"
                                                onClick={() => handleSendRequest(provider)}
                                                disabled={
                                                    Boolean(sendingProvider) ||
                                                    Boolean(selectedProvider)
                                                }
                                            >
                                                {sendingProvider === provider.id ? (
                                                    "Sending Request..."
                                                ) : (
                                                    <>
                                                        Send Request
                                                        <Send size={16} />
                                                    </>
                                                )}
                                            </button>
                                        )}
                                    </article>
                                ))}
                            </div>
                        )}

                        <div className="guest-booking-track-note">
                            <ShieldCheck size={20} />
                            <p>
                                {isRegisteredCustomer
                                    ? "Your booking is saved in your customer account. You can view its status from your dashboard."
                                    : "Keep your booking number and phone number safe. You can use them to track your booking status."}
                            </p>
                        </div>
                    </section>
                )}
            </div>
        </div>
    );
}

export default GuestBooking;

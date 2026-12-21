
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
    ArrowRight,
    CalendarDays,
    CarFront,
    CheckCircle2,
    Clock3,
    Filter,
    MapPin,
    RefreshCw,
    Search,
    Wrench,
    XCircle,
    ClipboardList,
    Wallet,
    CreditCard,
    Hash,
    Clock,
    BadgeCheck,
    Building2,
    Phone,
    Star,
    UserRound,
    MapPinned,
    BriefcaseBusiness,
    X,
    ShieldCheck,
    LoaderCircle,
    ChevronDown,
    ChevronUp,
    Navigation,
    FileText,
    CalendarCheck,
    CircleDollarSign
} from "lucide-react";

import api from "../../services/api";
import "./CustomerBookings.css";

function CustomerBookings() {
    const [bookings, setBookings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [activeFilter, setActiveFilter] = useState("all");
    const [searchTerm, setSearchTerm] = useState("");
    const [expandedBookings, setExpandedBookings] = useState([]);

    const [paymentBooking, setPaymentBooking] = useState(null);
    const [paymentDetails, setPaymentDetails] = useState({
        address: "",
        city: "",
        country: "Sri Lanka"
    });
    const [paymentLoading, setPaymentLoading] = useState(false);
    const [paymentError, setPaymentError] = useState("");

    const [reviewBooking, setReviewBooking] = useState(null);
    const [reviewRating, setReviewRating] = useState(5);
    const [reviewComment, setReviewComment] = useState("");
    const [reviewLoading, setReviewLoading] = useState(false);
    const [reviewError, setReviewError] = useState("");
    const [reviewedBookingIds, setReviewedBookingIds] = useState([]);

    const fetchBookings = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const response = await api.get("/bookings/customer/history");
            const data = response.data;

            setBookings(
                data.bookings ||
                data.history ||
                data.results ||
                []
            );

            try {
                const reviewResponse = await api.get("/reviews/customer/status");
                const reviewedIds = reviewResponse.data.reviewedBookingIds || [];

                setReviewedBookingIds(reviewedIds.map((id) => String(id)));
            } catch (reviewErr) {
                console.error("Unable to load review status:", reviewErr);
                setReviewedBookingIds([]);
            }
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to load your bookings. Please try again."
            );
            setBookings([]);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchBookings();
    }, [fetchBookings]);

    const filters = [
        { value: "all", label: "All Bookings" },
        { value: "pending", label: "Pending" },
        { value: "accepted", label: "Accepted" },
        { value: "on_the_way", label: "On The Way" },
        { value: "in_progress", label: "In Progress" },
        { value: "completed", label: "Completed" },
        { value: "cancelled", label: "Cancelled" },
        { value: "rejected", label: "Rejected" }
    ];

    const getStatusClass = (status) => {
        const classes = {
            pending: "customer-bookings-status-pending",
            accepted: "customer-bookings-status-accepted",
            on_the_way: "customer-bookings-status-progress",
            in_progress: "customer-bookings-status-progress",
            completed: "customer-bookings-status-completed",
            cancelled: "customer-bookings-status-cancelled",
            rejected: "customer-bookings-status-cancelled"
        };

        return classes[status] || "customer-bookings-status-default";
    };

    const formatStatus = (status) => {
        return (status || "Unknown")
            .replaceAll("_", " ")
            .replace(/\b\w/g, (letter) => letter.toUpperCase());
    };

    const formatDate = (date) => {
        if (!date) return "Date unavailable";

        const parsedDate = new Date(date);

        if (Number.isNaN(parsedDate.getTime())) {
            return "Date unavailable";
        }

        return parsedDate.toLocaleDateString("en-LK", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        });
    };

    const formatTime = (date) => {
        if (!date) return "";

        const parsedDate = new Date(date);

        if (Number.isNaN(parsedDate.getTime())) {
            return "";
        }

        return parsedDate.toLocaleTimeString("en-LK", {
            hour: "2-digit",
            minute: "2-digit"
        });
    };

    const formatCurrency = (amount) => {
        if (
            amount === null ||
            amount === undefined ||
            amount === "" ||
            !Number.isFinite(Number(amount))
        ) {
            return "Not available yet";
        }

        return `Rs. ${Number(amount).toLocaleString("en-LK", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        })}`;
    };

    const getPaymentStatusClass = (status) => {
        if (status === "paid") return "paid";
        if (status === "pending") return "pending";
        if (status === "failed") return "failed";

        return "default";
    };

    const getVehicleDetails = (booking) => {
        const type = booking.vehicle?.type || "Vehicle";
        return type.replaceAll("_", " ");
    };

    const getIssue = (booking) => {
        return (
            booking.breakdown?.issue ||
            booking.breakdown?.issueType ||
            "Vehicle Assistance"
        )
            .replaceAll("_", " ")
            .replace(/\b\w/g, (letter) => letter.toUpperCase());
    };

    const getLocation = (booking) => {
        return (
            booking.location?.address ||
            booking.breakdown?.location?.address ||
            booking.address ||
            "Location information unavailable"
        );
    };

    const getProviderDetails = (booking) => {
        const provider = booking.assignedProvider;

        if (!provider || typeof provider !== "object") {
            return null;
        }

        return {
            name: provider.user?.name || "Provider name unavailable",
            businessName: provider.businessName || "Business name unavailable",
            contactNumber: provider.contactNumber || "Contact number unavailable",
            providerPhone: provider.user?.phone || "",
            address: provider.address || "Business address unavailable",
            rating: Number(provider.averageRating) || 0,
            totalReviews: Number(provider.totalReviews) || 0
        };
    };

    const canTrackProvider = (booking) => {
        return (
            booking.providerResponse === "accepted" &&
            ["accepted", "on_the_way"].includes(booking.status) &&
            Boolean(booking.assignedProvider)
        );
    };

    const filteredBookings = useMemo(() => {
        return bookings.filter((booking) => {
            const matchesStatus =
                activeFilter === "all" ||
                booking.status === activeFilter;

            const provider = getProviderDetails(booking);
            const search = searchTerm.trim().toLowerCase();

            const searchableText = [
                booking.bookingNumber,
                booking.vehicle?.type,
                booking.vehicle?.registrationNumber,
                booking.breakdown?.issue,
                booking.breakdown?.issueType,
                booking.status,
                getLocation(booking),
                provider?.name,
                provider?.businessName,
                provider?.contactNumber
            ]
                .filter(Boolean)
                .join(" ")
                .toLowerCase();

            return matchesStatus && searchableText.includes(search);
        });
    }, [bookings, activeFilter, searchTerm]);

    const getFilterCount = (filter) => {
        if (filter === "all") return bookings.length;

        return bookings.filter(
            (booking) => booking.status === filter
        ).length;
    };

    const getStatusIcon = (status) => {
        if (status === "completed") return <CheckCircle2 size={15} />;

        if (["cancelled", "rejected"].includes(status)) {
            return <XCircle size={15} />;
        }

        if (status === "pending") return <Clock3 size={15} />;

        return <Wrench size={15} />;
    };

    const toggleBookingDetails = (bookingId) => {
        setExpandedBookings((previous) =>
            previous.includes(bookingId)
                ? previous.filter((id) => id !== bookingId)
                : [...previous, bookingId]
        );
    };

    const openPaymentForm = (booking) => {
        setPaymentBooking(booking);
        setPaymentError("");
        setPaymentDetails({
            address: "",
            city: "",
            country: "Sri Lanka"
        });
    };

    const closePaymentForm = () => {
        if (paymentLoading) return;

        setPaymentBooking(null);
        setPaymentError("");
    };

    const handlePaymentDetailsChange = (event) => {
        const { name, value } = event.target;

        setPaymentDetails((previous) => ({
            ...previous,
            [name]: value
        }));
    };

    const handlePaymentSubmit = async (event) => {
        event.preventDefault();

        if (!paymentBooking?._id) {
            setPaymentError("Booking information is unavailable.");
            return;
        }

        if (
            !paymentDetails.address.trim() ||
            !paymentDetails.city.trim() ||
            !paymentDetails.country.trim()
        ) {
            setPaymentError("Please complete all address fields.");
            return;
        }

        try {
            setPaymentLoading(true);
            setPaymentError("");

            const response = await api.post("/payments/initiate", {
                bookingId: paymentBooking._id,
                address: paymentDetails.address.trim(),
                city: paymentDetails.city.trim(),
                country: paymentDetails.country.trim()
            });

            const { checkoutUrl, checkoutData } = response.data;

            if (
                !checkoutUrl ||
                !checkoutData ||
                !checkoutData.merchant_id ||
                !checkoutData.hash ||
                !checkoutData.order_id
            ) {
                throw new Error("Invalid payment checkout response.");
            }

            const form = document.createElement("form");

            form.method = "POST";
            form.action = checkoutUrl;
            form.style.display = "none";

            Object.entries(checkoutData).forEach(([key, value]) => {
                const input = document.createElement("input");

                input.type = "hidden";
                input.name = key;
                input.value = String(value);

                form.appendChild(input);
            });

            document.body.appendChild(form);
            form.submit();
        } catch (err) {
            setPaymentError(
                err.response?.data?.message ||
                err.message ||
                "Unable to start the payment. Please try again."
            );

            setPaymentLoading(false);
        }
    };

    const openReviewForm = (booking) => {
        if (reviewedBookingIds.includes(String(booking._id))) {
            return;
        }

        setReviewBooking(booking);
        setReviewRating(5);
        setReviewComment("");
        setReviewError("");
    };

    const closeReviewForm = () => {
        if (reviewLoading) return;

        setReviewBooking(null);
        setReviewError("");
    };

    const handleReviewSubmit = async (event) => {
        event.preventDefault();

        if (!reviewBooking?._id) {
            setReviewError("Booking information is unavailable.");
            return;
        }

        if (
            !Number.isInteger(Number(reviewRating)) ||
            Number(reviewRating) < 1 ||
            Number(reviewRating) > 5
        ) {
            setReviewError("Please select a valid rating.");
            return;
        }

        try {
            setReviewLoading(true);
            setReviewError("");

            const response = await api.post("/reviews/customer", {
                bookingId: reviewBooking._id,
                rating: Number(reviewRating),
                comment: reviewComment.trim()
            });

            const providerRating = response.data.providerRating;
            const bookingId = String(reviewBooking._id);

            setReviewedBookingIds((previous) => {
                if (previous.includes(bookingId)) {
                    return previous;
                }

                return [...previous, bookingId];
            });

            setBookings((previous) =>
                previous.map((booking) => {
                    if (String(booking._id) !== bookingId) {
                        return booking;
                    }

                    return {
                        ...booking,
                        assignedProvider: {
                            ...booking.assignedProvider,
                            averageRating: providerRating.averageRating,
                            totalReviews: providerRating.totalReviews
                        }
                    };
                })
            );

            setReviewBooking(null);
            setReviewComment("");
            setReviewRating(5);
        } catch (err) {
            setReviewError(
                err.response?.data?.message ||
                "Unable to submit your review. Please try again."
            );
        } finally {
            setReviewLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="customer-bookings-loading">
                <div className="customer-bookings-spinner"></div>
                <p>Loading your bookings...</p>
            </div>
        );
    }

    return (
        <div className="customer-bookings-page">
            <div className="customer-bookings-heading">
                <div>
                    <span className="customer-bookings-eyebrow">
                        CUSTOMER WORKSPACE
                    </span>
                    <h1>My Bookings</h1>
                    <p>
                        View and manage all your vehicle assistance bookings.
                    </p>
                </div>

                <button
                    type="button"
                    className="customer-bookings-refresh"
                    onClick={fetchBookings}
                >
                    <RefreshCw size={17} />
                    Refresh
                </button>
            </div>

            {error && (
                <div className="customer-bookings-error">
                    <XCircle size={18} />
                    <span>{error}</span>
                    <button type="button" onClick={fetchBookings}>
                        Try Again
                    </button>
                </div>
            )}

            <div className="customer-bookings-overview">
                <div className="customer-bookings-overview-icon">
                    <ClipboardList size={25} />
                </div>

                <div className="customer-bookings-overview-info">
                    <span>TOTAL BOOKINGS</span>
                    <h2>{bookings.length}</h2>
                    <p>Your complete assistance booking history</p>
                </div>

                <Link
                    to="/book-assistance"
                    className="customer-bookings-new-button"
                >
                    <Wrench size={17} />
                    New Request
                </Link>
            </div>

            <section className="customer-bookings-section">
                <div className="customer-bookings-section-heading">
                    <div>
                        <h2>Booking History</h2>
                        <p>
                            Each booking has its own details and status.
                        </p>
                    </div>

                    <span className="customer-bookings-result-count">
                        {filteredBookings.length}{" "}
                        {filteredBookings.length === 1 ? "Booking" : "Bookings"}
                    </span>
                </div>

                <div className="customer-bookings-toolbar">
                    <div className="customer-bookings-search">
                        <Search size={18} />
                        <input
                            type="text"
                            placeholder="Search booking, vehicle, issue or provider..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>

                    <div className="customer-bookings-filter-label">
                        <Filter size={16} />
                        Filter by status
                    </div>
                </div>

                <div className="customer-bookings-filters">
                    {filters.map((filter) => (
                        <button
                            key={filter.value}
                            type="button"
                            className={activeFilter === filter.value ? "active" : ""}
                            onClick={() => setActiveFilter(filter.value)}
                        >
                            {filter.label}
                            <span>{getFilterCount(filter.value)}</span>
                        </button>
                    ))}
                </div>

                {filteredBookings.length === 0 ? (
                    <div className="customer-bookings-empty">
                        <div className="customer-bookings-empty-icon">
                            <CalendarDays size={30} />
                        </div>

                        <h3>
                            {bookings.length === 0
                                ? "No Bookings Yet"
                                : "No Matching Bookings"}
                        </h3>

                        <p>
                            {bookings.length === 0
                                ? "You haven't made any vehicle assistance bookings yet. Create a request whenever you need help."
                                : "No bookings match your current search or selected status. Try changing your filters."}
                        </p>

                        {bookings.length === 0 ? (
                            <Link to="/book-assistance">
                                Request Assistance
                                <ArrowRight size={16} />
                            </Link>
                        ) : (
                            <button
                                type="button"
                                onClick={() => {
                                    setActiveFilter("all");
                                    setSearchTerm("");
                                }}
                            >
                                Clear Filters
                            </button>
                        )}
                    </div>
                ) : (
                    <div className="customer-bookings-list">
                        {filteredBookings.map((booking) => {
                            const provider = getProviderDetails(booking);
                            const registrationNumber =
                                booking.vehicle?.registrationNumber || "";

                            const hasCostInformation =
                                (booking.estimatedCost !== null &&
                                    booking.estimatedCost !== undefined) ||
                                (booking.finalCost !== null &&
                                    booking.finalCost !== undefined);

                            const showCostSection =
                                booking.status === "completed" ||
                                hasCostInformation;

                            const isExpanded =
                                expandedBookings.includes(booking._id);

                            const description =
                                booking.breakdown?.description ||
                                booking.description ||
                                "";

                            return (
                                <article
                                    className="customer-bookings-card"
                                    key={booking._id}
                                >
                                    <div className="customer-bookings-card-top">
                                        <div className="customer-bookings-card-title">
                                            <div className="customer-bookings-vehicle-icon">
                                                <Wrench size={23} />
                                            </div>

                                            <div className="customer-bookings-title-info">
                                                <span className="customer-bookings-small-label">
                                                    BOOKING REQUEST
                                                </span>

                                                <h3>{getIssue(booking)}</h3>

                                                <span className="customer-bookings-booking-number">
                                                    <Hash size={13} />
                                                    {booking.bookingNumber ||
                                                        "Booking number unavailable"}
                                                </span>
                                            </div>
                                        </div>

                                        <span
                                            className={`customer-bookings-status ${getStatusClass(
                                                booking.status
                                            )}`}
                                        >
                                            {getStatusIcon(booking.status)}
                                            {formatStatus(booking.status)}
                                        </span>
                                    </div>

                                    <div className="customer-bookings-card-summary">
                                        <div className="customer-bookings-summary-item">
                                            <div className="customer-bookings-summary-icon vehicle-summary-icon">
                                                <CarFront size={19} />
                                            </div>
                                            <div>
                                                <span>YOUR VEHICLE</span>
                                                <strong>{getVehicleDetails(booking)}</strong>
                                                <small>
                                                    {registrationNumber || "Registration not provided"}
                                                </small>
                                            </div>
                                        </div>

                                        <div className="customer-bookings-summary-item">
                                            <div className="customer-bookings-summary-icon date-summary-icon">
                                                <CalendarDays size={19} />
                                            </div>
                                            <div>
                                                <span>REQUEST DATE</span>
                                                <strong>{formatDate(booking.createdAt)}</strong>
                                                <small>
                                                    {formatTime(booking.createdAt) || "Time unavailable"}
                                                </small>
                                            </div>
                                        </div>

                                        <div className="customer-bookings-summary-item">
                                            <div className="customer-bookings-summary-icon location-summary-icon">
                                                <MapPin size={19} />
                                            </div>
                                            <div>
                                                <span>BREAKDOWN LOCATION</span>
                                                <strong>{getLocation(booking)}</strong>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="customer-bookings-service-note">
                                        <div className="customer-bookings-service-note-icon">
                                            <FileText size={17} />
                                        </div>
                                        <div>
                                            <span>REQUESTED ASSISTANCE</span>
                                            <strong>{getIssue(booking)}</strong>
                                            {description && (
                                                <p>{description}</p>
                                            )}
                                        </div>
                                    </div>

                                    {provider && (
                                        <div className="customer-bookings-provider-section">
                                            <div className="customer-bookings-section-title">
                                                <div className="customer-bookings-section-title-icon provider-title-icon">
                                                    <BriefcaseBusiness size={18} />
                                                </div>
                                                <div>
                                                    <h4>Service Provider</h4>
                                                    <p>Provider assigned to your booking</p>
                                                </div>
                                            </div>

                                            <div className="customer-bookings-provider-main">
                                                <div className="customer-bookings-provider-avatar">
                                                    <UserRound size={25} />
                                                </div>

                                                <div className="customer-bookings-provider-identity">
                                                    <span>PROVIDER</span>
                                                    <h3>{provider.name}</h3>
                                                    <p>
                                                        <Building2 size={14} />
                                                        {provider.businessName}
                                                    </p>
                                                </div>

                                                <div className="customer-bookings-provider-rating">
                                                    <div>
                                                        <Star size={16} fill="currentColor" />
                                                        <strong>{provider.rating.toFixed(1)}</strong>
                                                        <span>/ 5</span>
                                                    </div>
                                                    <small>
                                                        {provider.totalReviews}{" "}
                                                        {provider.totalReviews === 1 ? "Review" : "Reviews"}
                                                    </small>
                                                </div>
                                            </div>

                                            {booking.status === "completed" && (
                                                <div className="customer-bookings-provider-grid">
                                                    <div className="customer-bookings-provider-item">
                                                        <div className="provider-detail-icon phone-icon">
                                                            <Phone size={16} />
                                                        </div>
                                                        <div>
                                                            <span>Business Contact</span>
                                                            <strong>{provider.contactNumber}</strong>
                                                        </div>
                                                    </div>

                                                    {provider.providerPhone && (
                                                        <div className="customer-bookings-provider-item">
                                                            <div className="provider-detail-icon personal-phone-icon">
                                                                <UserRound size={16} />
                                                            </div>
                                                            <div>
                                                                <span>Provider Phone</span>
                                                                <strong>{provider.providerPhone}</strong>
                                                            </div>
                                                        </div>
                                                    )}

                                                    <div className="customer-bookings-provider-item provider-address-item">
                                                        <div className="provider-detail-icon address-icon">
                                                            <MapPinned size={16} />
                                                        </div>
                                                        <div>
                                                            <span>Business Address</span>
                                                            <strong>{provider.address}</strong>
                                                        </div>
                                                    </div>
                                                </div>
                                            )}

                                            {booking.status === "completed" && (
                                                <div className="customer-bookings-review-action">
                                                    {reviewedBookingIds.includes(String(booking._id)) ? (
                                                        <div className="customer-bookings-review-submitted">
                                                            <CheckCircle2 size={17} />
                                                            Review Submitted
                                                        </div>
                                                    ) : (
                                                        <button
                                                            type="button"
                                                            className="customer-bookings-review-button"
                                                            onClick={() => openReviewForm(booking)}
                                                        >
                                                            <Star size={17} />
                                                            Write a Review
                                                        </button>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    )}

                                    {showCostSection && (
                                        <div className="customer-bookings-cost-section">
                                            <div className="customer-bookings-section-title">
                                                <div className="customer-bookings-section-title-icon cost-title-icon">
                                                    <Wallet size={18} />
                                                </div>
                                                <div>
                                                    <h4>Payment Summary</h4>
                                                    <p>Cost details for this booking</p>
                                                </div>
                                            </div>

                                            <div className="customer-bookings-cost-grid">
                                                <div className="customer-bookings-cost-item estimated-cost">
                                                    <span>ESTIMATED COST</span>
                                                    <strong>
                                                        {formatCurrency(booking.estimatedCost)}
                                                    </strong>
                                                </div>

                                                <div className="customer-bookings-cost-item repair-cost">
                                                    <span>REPAIR COST</span>
                                                    <strong>
                                                        {formatCurrency(booking.repairCost)}
                                                    </strong>
                                                </div>

                                                <div className="customer-bookings-cost-item final-cost">
                                                    <span>FINAL AMOUNT</span>
                                                    <strong>
                                                        {formatCurrency(booking.finalCost)}
                                                    </strong>
                                                </div>

                                                <div className="customer-bookings-cost-item payment-cost">
                                                    <span>PAYMENT STATUS</span>
                                                    <strong
                                                        className={`customer-bookings-payment-status ${getPaymentStatusClass(
                                                            booking.paymentStatus
                                                        )}`}
                                                    >
                                                        <CreditCard size={14} />
                                                        {formatStatus(booking.paymentStatus)}
                                                    </strong>
                                                </div>
                                            </div>

                                            {booking.status === "completed" &&
                                                booking.paymentStatus !== "paid" && (
                                                    <div className="customer-bookings-pay-action">
                                                        <div>
                                                            <strong>Complete your payment</strong>
                                                            <p>
                                                                Pay securely through PayHere.
                                                            </p>
                                                        </div>

                                                        <button
                                                            type="button"
                                                            className="customer-bookings-pay-button"
                                                            onClick={() => openPaymentForm(booking)}
                                                            disabled={
                                                                !Number.isFinite(Number(booking.finalCost)) ||
                                                                Number(booking.finalCost) <= 0
                                                            }
                                                        >
                                                            <CreditCard size={17} />
                                                            Pay Now
                                                            <ArrowRight size={16} />
                                                        </button>
                                                    </div>
                                                )}

                                            {booking.paymentStatus === "paid" && (
                                                <div className="customer-bookings-payment-success">
                                                    <ShieldCheck size={18} />
                                                    <span>
                                                        Payment successfully completed for this booking.
                                                    </span>
                                                </div>
                                            )}
                                        </div>
                                    )}

                                    <div className="customer-bookings-card-actions">
                                        {canTrackProvider(booking) && (
                                            <Link
                                                to={`/customer/tracking/${booking._id}`}
                                                className="customer-bookings-track-button"
                                            >
                                                <Navigation size={17} />
                                                Track Provider
                                                <ArrowRight size={16} />
                                            </Link>
                                        )}

                                        <button
                                            type="button"
                                            className="customer-bookings-details-toggle"
                                            onClick={() => toggleBookingDetails(booking._id)}
                                        >
                                            {isExpanded ? (
                                                <>
                                                    Hide Booking Details
                                                    <ChevronUp size={17} />
                                                </>
                                            ) : (
                                                <>
                                                    View Booking Details
                                                    <ChevronDown size={17} />
                                                </>
                                            )}
                                        </button>

                                        <div className="customer-bookings-card-id">
                                            <span>BOOKING ID</span>
                                            <strong>{booking._id || "Unavailable"}</strong>
                                        </div>
                                    </div>

                                    {isExpanded && (
                                        <div className="customer-bookings-expanded-details">
                                            <div className="customer-bookings-expanded-heading">
                                                <ClipboardList size={18} />
                                                <h4>Complete Booking Information</h4>
                                            </div>

                                            <div className="customer-bookings-expanded-grid">
                                                <div>
                                                    <span>Booking Number</span>
                                                    <strong>{booking.bookingNumber || "Unavailable"}</strong>
                                                </div>

                                                <div>
                                                    <span>Booking Status</span>
                                                    <strong>{formatStatus(booking.status)}</strong>
                                                </div>

                                                <div>
                                                    <span>Vehicle Type</span>
                                                    <strong>{getVehicleDetails(booking)}</strong>
                                                </div>

                                                <div>
                                                    <span>Registration Number</span>
                                                    <strong>{registrationNumber || "Not provided"}</strong>
                                                </div>

                                                <div>
                                                    <span>Issue Type</span>
                                                    <strong>{getIssue(booking)}</strong>
                                                </div>

                                                <div>
                                                    <span>Created Date</span>
                                                    <strong>{formatDate(booking.createdAt)}</strong>
                                                </div>

                                                <div className="expanded-location">
                                                    <span>Breakdown Address</span>
                                                    <strong>{getLocation(booking)}</strong>
                                                </div>

                                                {description && (
                                                    <div className="expanded-description">
                                                        <span>Problem Description</span>
                                                        <strong>{description}</strong>
                                                    </div>
                                                )}

                                                <div>
                                                    <span>Estimated Cost</span>
                                                    <strong>{formatCurrency(booking.estimatedCost)}</strong>
                                                </div>

                                                <div>
                                                    <span>Repair Cost</span>
                                                    <strong>{formatCurrency(booking.repairCost)}</strong>
                                                </div>

                                                <div>
                                                    <span>Final Cost</span>
                                                    <strong>{formatCurrency(booking.finalCost)}</strong>
                                                </div>

                                                <div>
                                                    <span>Payment Status</span>
                                                    <strong>{formatStatus(booking.paymentStatus)}</strong>
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </article>
                            );
                        })}
                    </div>
                )}
            </section>

            <div className="customer-bookings-bottom-help">
                <div>
                    <h3>Need roadside assistance?</h3>
                    <p>
                        Create a new request and connect with nearby service providers.
                    </p>
                </div>

                <Link to="/book-assistance">
                    Get Assistance
                    <ArrowRight size={16} />
                </Link>
            </div>

            {reviewBooking && (
                <div
                    className="customer-review-modal-overlay"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) {
                            closeReviewForm();
                        }
                    }}
                >
                    <div
                        className="customer-review-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="customer-review-title"
                    >
                        <div className="customer-review-modal-header">
                            <div className="customer-review-modal-icon">
                                <Star size={24} />
                            </div>

                            <button
                                type="button"
                                className="customer-review-modal-close"
                                onClick={closeReviewForm}
                                disabled={reviewLoading}
                                aria-label="Close review form"
                            >
                                <X size={20} />
                            </button>

                            <span>SHARE YOUR EXPERIENCE</span>
                            <h2 id="customer-review-title">Rate Your Service</h2>
                            <p>How was your vehicle assistance experience?</p>
                        </div>

                        <form
                            className="customer-review-form"
                            onSubmit={handleReviewSubmit}
                        >
                            <div className="customer-review-provider">
                                <div className="customer-review-provider-icon">
                                    <Building2 size={23} />
                                </div>

                                <div>
                                    <span>SERVICE PROVIDER</span>
                                    <strong>
                                        {getProviderDetails(reviewBooking)?.businessName ||
                                            "Service Provider"}
                                    </strong>
                                </div>
                            </div>

                            <div className="customer-review-rating-section">
                                <h3>Your Rating</h3>

                                <div className="customer-review-stars">
                                    {[1, 2, 3, 4, 5].map((star) => (
                                        <button
                                            key={star}
                                            type="button"
                                            className={star <= reviewRating ? "active" : ""}
                                            onClick={() => setReviewRating(star)}
                                            disabled={reviewLoading}
                                            aria-label={`Rate ${star} out of 5 stars`}
                                        >
                                            <Star
                                                size={34}
                                                fill={star <= reviewRating ? "currentColor" : "none"}
                                            />
                                        </button>
                                    ))}
                                </div>

                                <strong>
                                    {[
                                        "Select your rating",
                                        "Poor",
                                        "Fair",
                                        "Good",
                                        "Very Good",
                                        "Excellent"
                                    ][reviewRating]}
                                </strong>
                            </div>

                            <div className="customer-review-comment-field">
                                <label htmlFor="customer-review-comment">
                                    Your Feedback
                                </label>

                                <textarea
                                    id="customer-review-comment"
                                    value={reviewComment}
                                    onChange={(event) => setReviewComment(event.target.value)}
                                    placeholder="Tell us about your experience with this service provider..."
                                    maxLength={1000}
                                    rows={5}
                                    disabled={reviewLoading}
                                />

                                <span>{reviewComment.length}/1000 characters</span>
                            </div>

                            {reviewError && (
                                <div className="customer-review-error">
                                    <XCircle size={17} />
                                    {reviewError}
                                </div>
                            )}

                            <button
                                type="submit"
                                className="customer-review-submit"
                                disabled={reviewLoading}
                            >
                                {reviewLoading ? (
                                    <>
                                        <LoaderCircle
                                            size={18}
                                            className="customer-payment-spinner"
                                        />
                                        Submitting Review...
                                    </>
                                ) : (
                                    <>
                                        <Star size={18} />
                                        Submit Review
                                    </>
                                )}
                            </button>

                            <button
                                type="button"
                                className="customer-review-cancel"
                                onClick={closeReviewForm}
                                disabled={reviewLoading}
                            >
                                Cancel
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {paymentBooking && (
                <div
                    className="customer-payment-modal-overlay"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) {
                            closePaymentForm();
                        }
                    }}
                >
                    <div
                        className="customer-payment-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="customer-payment-modal-title"
                    >
                        <div className="customer-payment-modal-header">
                            <div className="customer-payment-modal-icon">
                                <CreditCard size={23} />
                            </div>

                            <button
                                type="button"
                                className="customer-payment-modal-close"
                                onClick={closePaymentForm}
                                disabled={paymentLoading}
                                aria-label="Close payment form"
                            >
                                <X size={20} />
                            </button>

                            <span>SECURE ONLINE PAYMENT</span>
                            <h2 id="customer-payment-modal-title">
                                Complete Your Payment
                            </h2>
                            <p>
                                Enter your billing address to continue to PayHere.
                            </p>
                        </div>

                        <div className="customer-payment-booking-summary">
                            <div>
                                <span>BOOKING NUMBER</span>
                                <strong>{paymentBooking.bookingNumber}</strong>
                            </div>

                            <div>
                                <span>TOTAL AMOUNT</span>
                                <strong>{formatCurrency(paymentBooking.finalCost)}</strong>
                            </div>
                        </div>

                        <form
                            className="customer-payment-form"
                            onSubmit={handlePaymentSubmit}
                        >
                            <div className="customer-payment-form-heading">
                                <MapPinned size={18} />
                                <div>
                                    <h3>Billing Address</h3>
                                    <p>Required by PayHere to process your payment.</p>
                                </div>
                            </div>

                            <div className="customer-payment-field">
                                <label htmlFor="payment-address">Address</label>
                                <input
                                    id="payment-address"
                                    name="address"
                                    type="text"
                                    placeholder="Enter your billing address"
                                    value={paymentDetails.address}
                                    onChange={handlePaymentDetailsChange}
                                    required
                                    maxLength={150}
                                    disabled={paymentLoading}
                                />
                            </div>

                            <div className="customer-payment-form-row">
                                <div className="customer-payment-field">
                                    <label htmlFor="payment-city">City</label>
                                    <input
                                        id="payment-city"
                                        name="city"
                                        type="text"
                                        placeholder="Enter city"
                                        value={paymentDetails.city}
                                        onChange={handlePaymentDetailsChange}
                                        required
                                        maxLength={80}
                                        disabled={paymentLoading}
                                    />
                                </div>

                                <div className="customer-payment-field">
                                    <label htmlFor="payment-country">Country</label>
                                    <input
                                        id="payment-country"
                                        name="country"
                                        type="text"
                                        placeholder="Enter country"
                                        value={paymentDetails.country}
                                        onChange={handlePaymentDetailsChange}
                                        required
                                        maxLength={80}
                                        disabled={paymentLoading}
                                    />
                                </div>
                            </div>

                            {paymentError && (
                                <div className="customer-payment-error">
                                    <XCircle size={17} />
                                    <span>{paymentError}</span>
                                </div>
                            )}

                            <div className="customer-payment-security-note">
                                <ShieldCheck size={18} />
                                <span>
                                    Your payment will be securely processed by PayHere.
                                    Your card details are not stored by Vehicle Assist.
                                </span>
                            </div>

                            <button
                                type="submit"
                                className="customer-payment-submit"
                                disabled={paymentLoading}
                            >
                                {paymentLoading ? (
                                    <>
                                        <LoaderCircle
                                            size={18}
                                            className="customer-payment-spinner"
                                        />
                                        Preparing Payment...
                                    </>
                                ) : (
                                    <>
                                        <CreditCard size={18} />
                                        Continue to PayHere
                                        <ArrowRight size={17} />
                                    </>
                                )}
                            </button>

                            <button
                                type="button"
                                className="customer-payment-cancel"
                                onClick={closePaymentForm}
                                disabled={paymentLoading}
                            >
                                Cancel
                            </button>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}

export default CustomerBookings;

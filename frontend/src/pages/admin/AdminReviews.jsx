
import { useEffect, useMemo, useState } from "react";
import {
    Star,
    Search,
    RefreshCw,
    AlertCircle,
    UserRound,
    Building2,
    CalendarDays,
    MessageSquare,
    Phone,
    ClipboardList,
    TrendingUp,
    Award
} from "lucide-react";

import api from "../../services/api";
import "./AdminReviews.css";

function AdminReviews() {
    const [reviews, setReviews] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState("");
    const [ratingFilter, setRatingFilter] = useState("all");
    const [error, setError] = useState("");

    const fetchReviews = async () => {
        setLoading(true);
        setError("");

        try {
            const response = await api.get("/admin/reviews");
            setReviews(response.data.reviews || []);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to load reviews. Please try again."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchReviews();
    }, []);

    const formatDate = (date) => {
        if (!date) return "Not available";

        return new Date(date).toLocaleString("en-LK", {
            year: "numeric",
            month: "short",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        });
    };

    const renderStars = (rating, size = 17) => {
        return (
            <div className="admin-review-stars" aria-label={`${rating} out of 5 stars`}>
                {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                        key={star}
                        size={size}
                        fill={star <= rating ? "#E47B27" : "none"}
                        color={star <= rating ? "#E47B27" : "#C8D5CC"}
                        strokeWidth={1.8}
                    />
                ))}
            </div>
        );
    };

    const filteredReviews = useMemo(() => {
        return reviews.filter((review) => {
            const searchValue = [
                review.customerName,
                review.customerPhone,
                review.providerName,
                review.bookingNumber,
                review.comment
            ]
                .filter(Boolean)
                .join(" ")
                .toLowerCase();

            const matchesSearch = searchValue.includes(
                searchTerm.trim().toLowerCase()
            );

            const matchesRating =
                ratingFilter === "all" ||
                Number(review.rating) === Number(ratingFilter);

            return matchesSearch && matchesRating;
        });
    }, [reviews, searchTerm, ratingFilter]);

    const totalReviews = reviews.length;

    const averageRating = totalReviews > 0
        ? (
            reviews.reduce(
                (total, review) => total + Number(review.rating || 0),
                0
            ) / totalReviews
        ).toFixed(1)
        : "0.0";

    const fiveStarReviews = reviews.filter(
        (review) => Number(review.rating) === 5
    ).length;

    const lowRatingReviews = reviews.filter(
        (review) => Number(review.rating) <= 2
    ).length;

    return (
        <div className="admin-reviews-page">
            <div className="admin-reviews-heading">
                <div>
                    <span className="admin-reviews-eyebrow">
                        CUSTOMER FEEDBACK
                    </span>

                    <h1>Customer Reviews</h1>

                    <p>
                        Monitor customer feedback and review service provider
                        performance across the platform.
                    </p>
                </div>

                <button
                    type="button"
                    className="admin-reviews-refresh"
                    onClick={fetchReviews}
                    disabled={loading}
                >
                    <RefreshCw
                        size={17}
                        className={loading ? "admin-reviews-spinner" : ""}
                    />
                    Refresh
                </button>
            </div>

            <div className="admin-reviews-stats">
                <div className="admin-review-stat-card">
                    <div className="admin-review-stat-icon review-stat-total">
                        <MessageSquare size={22} />
                    </div>

                    <div>
                        <span>Total Reviews</span>
                        <strong>{loading ? "..." : totalReviews}</strong>
                    </div>
                </div>

                <div className="admin-review-stat-card">
                    <div className="admin-review-stat-icon review-stat-average">
                        <Star size={22} />
                    </div>

                    <div>
                        <span>Average Rating</span>
                        <strong>{loading ? "..." : `${averageRating} / 5`}</strong>
                    </div>
                </div>

                <div className="admin-review-stat-card">
                    <div className="admin-review-stat-icon review-stat-positive">
                        <Award size={22} />
                    </div>

                    <div>
                        <span>5-Star Reviews</span>
                        <strong>{loading ? "..." : fiveStarReviews}</strong>
                    </div>
                </div>

                <div className="admin-review-stat-card">
                    <div className="admin-review-stat-icon review-stat-low">
                        <TrendingUp size={22} />
                    </div>

                    <div>
                        <span>Low Ratings (1–2 Stars)</span>
                        <strong>{loading ? "..." : lowRatingReviews}</strong>
                    </div>
                </div>
            </div>

            {error && (
                <div className="admin-reviews-error" role="alert">
                    <AlertCircle size={18} />
                    <span>{error}</span>

                    <button type="button" onClick={fetchReviews}>
                        Retry
                    </button>
                </div>
            )}

            <div className="admin-reviews-toolbar">
                <div className="admin-reviews-search">
                    <Search size={18} />

                    <input
                        type="search"
                        placeholder="Search customer, provider, booking number or comment..."
                        value={searchTerm}
                        onChange={(event) => setSearchTerm(event.target.value)}
                    />
                </div>

                <select
                    value={ratingFilter}
                    onChange={(event) => setRatingFilter(event.target.value)}
                    aria-label="Filter reviews by rating"
                >
                    <option value="all">All Ratings</option>
                    <option value="5">5 Stars</option>
                    <option value="4">4 Stars</option>
                    <option value="3">3 Stars</option>
                    <option value="2">2 Stars</option>
                    <option value="1">1 Star</option>
                </select>
            </div>

            <div className="admin-reviews-list-heading">
                <div>
                    <h2>Review Records</h2>
                    <p>
                        View customer feedback, ratings and service provider details.
                    </p>
                </div>

                <span>{filteredReviews.length} Reviews</span>
            </div>

            {loading ? (
                <div className="admin-reviews-empty">
                    <RefreshCw
                        size={29}
                        className="admin-reviews-spinner"
                    />
                    <h3>Loading reviews...</h3>
                    <p>Please wait while customer reviews are retrieved.</p>
                </div>
            ) : filteredReviews.length === 0 ? (
                <div className="admin-reviews-empty">
                    <MessageSquare size={40} />
                    <h3>No Reviews Found</h3>
                    <p>
                        {reviews.length === 0
                            ? "No customer reviews have been submitted yet."
                            : "There are no reviews matching your search or rating filter."}
                    </p>
                </div>
            ) : (
                <div className="admin-reviews-list">
                    {filteredReviews.map((review) => (
                        <article
                            className="admin-review-card"
                            key={review._id}
                        >
                            <div className="admin-review-card-header">
                                <div className="admin-review-customer">
                                    <div className="admin-review-avatar">
                                        <UserRound size={23} />
                                    </div>

                                    <div>
                                        <span className="admin-review-label">
                                            CUSTOMER
                                        </span>

                                        <h3>
                                            {review.customerName || "Unknown Customer"}
                                        </h3>

                                        <p>
                                            <Phone size={13} />
                                            {review.customerPhone || "Not available"}
                                        </p>
                                    </div>
                                </div>

                                <div className="admin-review-rating">
                                    {renderStars(Number(review.rating || 0), 19)}

                                    <strong>
                                        {Number(review.rating || 0)}.0
                                        <span> / 5</span>
                                    </strong>
                                </div>
                            </div>

                            <div className="admin-review-details">
                                <div className="admin-review-detail-box">
                                    <h4>
                                        <Building2 size={16} />
                                        Service Provider
                                    </h4>

                                    <p>
                                        {review.providerName || "Not available"}
                                    </p>
                                </div>

                                <div className="admin-review-detail-box">
                                    <h4>
                                        <ClipboardList size={16} />
                                        Booking Number
                                    </h4>

                                    <p>
                                        {review.bookingNumber || "Not available"}
                                    </p>
                                </div>

                                <div className="admin-review-detail-box">
                                    <h4>
                                        <CalendarDays size={16} />
                                        Review Date
                                    </h4>

                                    <p>{formatDate(review.createdAt)}</p>
                                </div>
                            </div>

                            <div className="admin-review-comment-section">
                                <div className="admin-review-comment-heading">
                                    <MessageSquare size={17} />
                                    <h4>Customer Feedback</h4>
                                </div>

                                <p>
                                    {review.comment || "No written feedback provided."}
                                </p>
                            </div>

                            <div className="admin-review-card-footer">
                                <span>
                                    <Star size={14} />
                                    Customer Rating: {review.rating} out of 5
                                </span>

                                <span className="admin-review-booking-status">
                                    {review.bookingStatus
                                        ?.replaceAll("_", " ") || "N/A"}
                                </span>
                            </div>
                        </article>
                    ))}
                </div>
            )}
        </div>
    );
}

export default AdminReviews;

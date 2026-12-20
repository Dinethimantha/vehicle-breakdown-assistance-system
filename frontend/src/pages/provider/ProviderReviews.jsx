
import { useCallback, useEffect, useMemo, useState } from "react";
import {
    Star,
    Search,
    RefreshCw,
    AlertCircle,
    UserRound,
    Phone,
    CalendarDays,
    MessageSquare,
    Award,
    TrendingUp
} from "lucide-react";

import api from "../../services/api";
import "./ProviderReviews.css";

function ProviderReviews() {
    const [profile, setProfile] = useState(null);
    const [reviews, setReviews] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [searchTerm, setSearchTerm] = useState("");
    const [ratingFilter, setRatingFilter] = useState("all");

    const fetchReviews = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const profileResponse = await api.get("/providers/profile");

            const provider =
                profileResponse.data.provider ||
                profileResponse.data.profile ||
                profileResponse.data.serviceProvider ||
                null;

            if (!provider?._id) {
                throw new Error("Unable to identify your service provider profile.");
            }

            setProfile(provider);

            const reviewsResponse = await api.get(
                `/reviews/provider/${provider._id}`
            );

            const data = reviewsResponse.data;

            setReviews(
                Array.isArray(data.reviews) ? data.reviews : []
            );
        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.message ||
                "Unable to load customer reviews. Please try again."
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchReviews();
    }, [fetchReviews]);

    const formatDate = (date) => {
        if (!date) return "Date unavailable";

        return new Date(date).toLocaleString("en-LK", {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        });
    };

    const renderStars = (rating, size = 18) => (
        <div className="provider-reviews-stars">
            {[1, 2, 3, 4, 5].map((star) => (
                <Star
                    key={star}
                    size={size}
                    fill={star <= Number(rating) ? "#E47B27" : "none"}
                    color={star <= Number(rating) ? "#E47B27" : "#C8D5CC"}
                    strokeWidth={1.8}
                />
            ))}
        </div>
    );

    const filteredReviews = useMemo(() => {
        return reviews.filter((review) => {
            const searchValue = [
                review.customerName,
                review.customerPhone,
                review.comment,
                review.bookingNumber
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

    const averageRating = totalReviews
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
        <div className="provider-reviews-page">

            <div className="provider-reviews-heading">
                <div>
                    <span className="provider-reviews-eyebrow">
                        CUSTOMER FEEDBACK
                    </span>

                    <h1>Customer Reviews</h1>

                    <p>
                        View customer feedback and understand how customers
                        rate your services.
                    </p>
                </div>

                <button
                    type="button"
                    className="provider-reviews-refresh"
                    onClick={fetchReviews}
                    disabled={loading}
                >
                    <RefreshCw
                        size={17}
                        className={loading ? "provider-reviews-spinner" : ""}
                    />
                    Refresh
                </button>
            </div>

            {error && (
                <div className="provider-reviews-error" role="alert">
                    <AlertCircle size={19} />
                    <span>{error}</span>

                    <button
                        type="button"
                        onClick={fetchReviews}
                    >
                        Retry
                    </button>
                </div>
            )}

            <div className="provider-reviews-stats">

                <div className="provider-review-stat-card">
                    <div className="provider-review-stat-icon review-stat-total">
                        <MessageSquare size={22} />
                    </div>

                    <div>
                        <span>Total Reviews</span>
                        <strong>{loading ? "..." : totalReviews}</strong>
                    </div>
                </div>

                <div className="provider-review-stat-card">
                    <div className="provider-review-stat-icon review-stat-average">
                        <Star size={22} />
                    </div>

                    <div>
                        <span>Average Rating</span>
                        <strong>{loading ? "..." : `${averageRating} / 5`}</strong>
                    </div>
                </div>

                <div className="provider-review-stat-card">
                    <div className="provider-review-stat-icon review-stat-positive">
                        <Award size={22} />
                    </div>

                    <div>
                        <span>5-Star Reviews</span>
                        <strong>{loading ? "..." : fiveStarReviews}</strong>
                    </div>
                </div>

                <div className="provider-review-stat-card">
                    <div className="provider-review-stat-icon review-stat-low">
                        <TrendingUp size={22} />
                    </div>

                    <div>
                        <span>Low Ratings (1–2)</span>
                        <strong>{loading ? "..." : lowRatingReviews}</strong>
                    </div>
                </div>

            </div>

            <div className="provider-reviews-summary">
                <div>
                    <span>YOUR BUSINESS</span>
                    <h2>{profile?.businessName || "Service Provider"}</h2>
                </div>

                <div className="provider-reviews-overall">
                    <div className="provider-reviews-overall-rating">
                        <Star size={23} fill="#E47B27" color="#E47B27" />
                        <strong>{averageRating}</strong>
                        <span>/ 5</span>
                    </div>

                    {renderStars(Number(averageRating), 16)}

                    <small>
                        Based on {totalReviews} customer reviews
                    </small>
                </div>
            </div>

            <div className="provider-reviews-toolbar">

                <div className="provider-reviews-search">
                    <Search size={18} />

                    <input
                        type="search"
                        placeholder="Search customer name, phone or comment..."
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

            <div className="provider-reviews-list-heading">
                <div>
                    <h2>Customer Feedback</h2>
                    <p>Reviews submitted by customers for your services.</p>
                </div>

                <span>{filteredReviews.length} Reviews</span>
            </div>

            {loading ? (
                <div className="provider-reviews-empty">
                    <RefreshCw
                        size={30}
                        className="provider-reviews-spinner"
                    />
                    <h3>Loading Reviews...</h3>
                    <p>Please wait while your customer reviews are retrieved.</p>
                </div>
            ) : filteredReviews.length === 0 ? (
                <div className="provider-reviews-empty">
                    <MessageSquare size={42} />

                    <h3>
                        {reviews.length === 0
                            ? "No Customer Reviews Yet"
                            : "No Matching Reviews"}
                    </h3>

                    <p>
                        {reviews.length === 0
                            ? "Customer reviews will appear here when customers rate your completed services."
                            : "Try changing your search term or rating filter."}
                    </p>
                </div>
            ) : (
                <div className="provider-reviews-list">

                    {filteredReviews.map((review) => (
                        <article
                            className="provider-review-card"
                            key={review._id}
                        >

                            <div className="provider-review-card-header">

                                <div className="provider-review-customer">
                                    <div className="provider-review-avatar">
                                        <UserRound size={23} />
                                    </div>

                                    <div>
                                        <span className="provider-review-label">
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

                                <div className="provider-review-rating">
                                    {renderStars(Number(review.rating || 0), 19)}

                                    <strong>
                                        {Number(review.rating || 0)}.0
                                        <span> / 5</span>
                                    </strong>
                                </div>

                            </div>

                            <div className="provider-review-comment">

                                <div className="provider-review-comment-heading">
                                    <MessageSquare size={17} />
                                    <h4>Customer Feedback</h4>
                                </div>

                                <p>
                                    {review.comment ||
                                        "No written feedback provided."}
                                </p>

                            </div>

                            <div className="provider-review-card-footer">
                                <span>
                                    <CalendarDays size={15} />
                                    {formatDate(review.createdAt)}
                                </span>

                                {review.bookingNumber && (
                                    <span className="provider-review-booking">
                                        Booking: {review.bookingNumber}
                                    </span>
                                )}
                            </div>

                        </article>
                    ))}

                </div>
            )}

        </div>
    );
}

export default ProviderReviews;

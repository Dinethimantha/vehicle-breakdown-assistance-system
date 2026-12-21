
import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import {
    MapPin,
    Navigation,
    RefreshCw,
    Clock,
    Phone,
    UserRound,
    Car,
    AlertCircle,
    CheckCircle,
    LoaderCircle,
    Radio
} from "lucide-react";
import {
    MapContainer,
    TileLayer,
    Marker,
    Popup,
    Polyline,
    useMap
} from "react-leaflet";
import L from "leaflet";
import { io } from "socket.io-client";
import { useAuth } from "../../context/AuthContext";
import api from "../../services/api";
import "leaflet/dist/leaflet.css";
import "./CustomerLiveTracking.css";

const socketUrl = (
    import.meta.env.VITE_API_URL || "http://localhost:5000/api"
).replace(/\/api\/?$/, "");

const createMarkerIcon = (className) =>
    L.divIcon({
        className: "customer-tracking-marker-wrapper",
        html: `<div class="customer-tracking-marker ${className}"></div>`,
        iconSize: [24, 24],
        iconAnchor: [12, 12]
    });

const providerIcon = createMarkerIcon("customer-provider-marker");
const breakdownIcon = createMarkerIcon("customer-breakdown-marker");

function MapUpdater({ center }) {
    const map = useMap();

    useEffect(() => {
        if (
            center &&
            Number.isFinite(center[0]) &&
            Number.isFinite(center[1])
        ) {
            map.setView(center, 14);
        }
    }, [center, map]);

    return null;
}

function getCoordinates(location) {
    if (!location) return null;

    // Leaflet coordinates: [latitude, longitude]
    if (Array.isArray(location)) {
        if (
            location.length >= 2 &&
            Number.isFinite(Number(location[0])) &&
            Number.isFinite(Number(location[1]))
        ) {
            return [Number(location[0]), Number(location[1])];
        }

        return null;
    }

    // Backend provider GPS format: { latitude, longitude }
    if (
        location.latitude !== undefined &&
        location.longitude !== undefined
    ) {
        const latitude = Number(location.latitude);
        const longitude = Number(location.longitude);

        if (
            Number.isFinite(latitude) &&
            Number.isFinite(longitude) &&
            latitude >= -90 &&
            latitude <= 90 &&
            longitude >= -180 &&
            longitude <= 180
        ) {
            return [latitude, longitude];
        }
    }

    // GeoJSON format: { coordinates: [longitude, latitude] }
    if (Array.isArray(location.coordinates)) {
        const [longitude, latitude] = location.coordinates;

        if (
            Number.isFinite(Number(latitude)) &&
            Number.isFinite(Number(longitude))
        ) {
            return [Number(latitude), Number(longitude)];
        }
    }

    // Nested location format
    if (location.location) {
        return getCoordinates(location.location);
    }

    return null;
}

function calculateDistance(start, end) {
    if (!start || !end) return null;

    const toRadians = (degrees) => degrees * (Math.PI / 180);
    const earthRadius = 6371;

    const latitudeDifference = toRadians(end[0] - start[0]);
    const longitudeDifference = toRadians(end[1] - start[1]);

    const a =
        Math.sin(latitudeDifference / 2) ** 2 +
        Math.cos(toRadians(start[0])) *
            Math.cos(toRadians(end[0])) *
            Math.sin(longitudeDifference / 2) ** 2;

    return (
        earthRadius *
        2 *
        Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
    );
}

function CustomerLiveTracking() {
    const { bookingId } = useParams();
    const { token } = useAuth();

    const [booking, setBooking] = useState(null);
    const [providerPosition, setProviderPosition] = useState(null);
    const [trackingStatus, setTrackingStatus] = useState("inactive");
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");
    const [socketConnected, setSocketConnected] = useState(false);
    const [lastUpdated, setLastUpdated] = useState(null);

    const customerPosition = useMemo(
        () => getCoordinates(booking?.location),
        [booking]
    );

    const distance = useMemo(
        () => calculateDistance(providerPosition, customerPosition),
        [providerPosition, customerPosition]
    );

    const estimatedMinutes =
        distance === null
            ? null
            : Math.max(1, Math.ceil((distance / 30) * 60));

    const mapCenter =
        providerPosition ||
        customerPosition ||
        [7.8731, 80.7718];

    const fetchTrackingDetails = useCallback(async (showLoader = true) => {
        if (showLoader) {
            setLoading(true);
        } else {
            setRefreshing(true);
        }

        setError("");

        try {
            const response = await api.get(
                `/bookings/customer/${bookingId}/live-tracking`
            );

            const data = response.data.data || response.data;
            const bookingData = data.booking || data;

            setBooking({
                ...bookingData,
                assignedProvider:
                    bookingData.assignedProvider || data.provider
            });

            const locationData =
                data.providerLocation ||
                data.tracking ||
                bookingData.providerLocation;

            const coordinates = getCoordinates(locationData);

            if (coordinates) {
                setProviderPosition(coordinates);
            } else {
                setProviderPosition(null);
            }

            const status =
                locationData?.trackingStatus ||
                data.trackingStatus ||
                "inactive";

            setTrackingStatus(status);

            if (locationData?.lastUpdated) {
                setLastUpdated(locationData.lastUpdated);
            } else {
                setLastUpdated(null);
            }
        } catch (err) {
            console.error("Customer live tracking error:", err);

            setError(
                err.response?.data?.message ||
                "Unable to load live tracking details. Please check your booking."
            );
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [bookingId]);

    useEffect(() => {
        fetchTrackingDetails();
    }, [fetchTrackingDetails]);

    useEffect(() => {
        if (!token || !bookingId) return;

        const socket = io(socketUrl, {
            auth: { token },
            transports: ["websocket", "polling"]
        });

        socket.on("connect", () => {
            setSocketConnected(true);

            socket.emit(
                "join-booking-tracking",
                { bookingId },
                (response) => {
                    if (response?.success === false) {
                        setError(
                            response.message ||
                            "Unable to connect to this booking's live tracking."
                        );
                    }
                }
            );
        });

        socket.on("disconnect", () => {
            setSocketConnected(false);
        });

        socket.on("connect_error", (err) => {
            console.error("Tracking socket connection error:", err);
            setSocketConnected(false);
        });

        socket.on("provider-location-updated", (payload) => {
            if (
                payload?.bookingId &&
                String(payload.bookingId) !== String(bookingId)
            ) {
                return;
            }

            const coordinates = getCoordinates(
                payload?.location ||
                payload?.providerLocation ||
                payload
            );

            if (coordinates) {
                setProviderPosition(coordinates);
                setLastUpdated(
                    payload?.lastUpdated || new Date().toISOString()
                );
            }

            if (payload?.trackingStatus) {
                setTrackingStatus(payload.trackingStatus);
            }
        });

        socket.on("provider-tracking-stopped", (payload) => {
            if (
                payload?.bookingId &&
                String(payload.bookingId) !== String(bookingId)
            ) {
                return;
            }

            setTrackingStatus("stopped");
        });

        socket.on("provider-arrived", (payload) => {
            if (
                payload?.bookingId &&
                String(payload.bookingId) !== String(bookingId)
            ) {
                return;
            }

            setTrackingStatus("arrived");
        });

        return () => {
            socket.disconnect();
        };
    }, [token, bookingId]);

    const formatUpdatedTime = () => {
        if (!lastUpdated) return "Waiting for location";

        const date = new Date(lastUpdated);

        if (Number.isNaN(date.getTime())) {
            return "Recently updated";
        }

        return date.toLocaleTimeString("en-LK", {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit"
        });
    };

    const providerName =
        booking?.assignedProvider?.businessName ||
        booking?.provider?.businessName ||
        "Assigned service provider";

    const providerPhone =
        booking?.assignedProvider?.contactNumber ||
        booking?.provider?.contactNumber ||
        "";

    if (loading) {
        return (
            <div className="customer-tracking-loading">
                <LoaderCircle size={38} className="customer-tracking-spin" />
                <h2>Loading Live Tracking</h2>
                <p>Please wait while we retrieve your booking details.</p>
            </div>
        );
    }

    return (
        <div className="customer-live-tracking-page">
            <div className="customer-tracking-header">
                <div>
                    <span className="customer-tracking-eyebrow">
                        CUSTOMER SERVICE TRACKING
                    </span>

                    <h1>Track Your Service Provider</h1>

                    <p>
                        Follow your assigned service provider's location
                        while they travel to your breakdown location.
                    </p>
                </div>

                <button
                    className="customer-tracking-refresh"
                    onClick={() => fetchTrackingDetails(false)}
                    disabled={refreshing}
                >
                    <RefreshCw
                        size={17}
                        className={refreshing ? "customer-tracking-spin" : ""}
                    />
                    Refresh
                </button>
            </div>

            {error && (
                <div className="customer-tracking-alert">
                    <AlertCircle size={19} />
                    <span>{error}</span>
                </div>
            )}

            {booking && (
                <>
                    <div className="customer-tracking-summary">
                        <div className="customer-summary-card booking">
                            <div className="customer-summary-icon">
                                <Car size={22} />
                            </div>

                            <div>
                                <span>Booking Number</span>
                                <strong>
                                    {booking.bookingNumber || "N/A"}
                                </strong>
                            </div>
                        </div>

                        <div className="customer-summary-card distance">
                            <div className="customer-summary-icon">
                                <Navigation size={22} />
                            </div>

                            <div>
                                <span>Approximate Distance</span>
                                <strong>
                                    {distance === null
                                        ? "Not available"
                                        : `${distance.toFixed(2)} km`}
                                </strong>
                            </div>
                        </div>

                        <div className="customer-summary-card eta">
                            <div className="customer-summary-icon">
                                <Clock size={22} />
                            </div>

                            <div>
                                <span>Estimated Travel Time</span>
                                <strong>
                                    {estimatedMinutes === null
                                        ? "Not available"
                                        : `${estimatedMinutes} min`}
                                </strong>
                            </div>
                        </div>
                    </div>

                    <div className="customer-tracking-main-grid">
                        <div className="customer-tracking-map-panel">
                            <div className="customer-tracking-map-heading">
                                <div>
                                    <h2>Live Location Map</h2>
                                    <p>
                                        Provider and your breakdown location
                                    </p>
                                </div>

                                <span
                                    className={`customer-live-badge ${
                                        trackingStatus === "sharing"
                                            ? "active"
                                            : ""
                                    }`}
                                >
                                    <span />
                                    {trackingStatus === "sharing"
                                        ? "LIVE"
                                        : trackingStatus === "arrived"
                                            ? "ARRIVED"
                                            : "TRACKING"}
                                </span>
                            </div>

                            <div className="customer-tracking-map">
                                <MapContainer
                                    center={mapCenter}
                                    zoom={13}
                                    scrollWheelZoom
                                    className="customer-leaflet-map"
                                >
                                    <MapUpdater center={mapCenter} />

                                    <TileLayer
                                        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                                    />

                                    {providerPosition && (
                                        <Marker
                                            position={providerPosition}
                                            icon={providerIcon}
                                        >
                                            <Popup>
                                                Service provider location
                                            </Popup>
                                        </Marker>
                                    )}

                                    {customerPosition && (
                                        <Marker
                                            position={customerPosition}
                                            icon={breakdownIcon}
                                        >
                                            <Popup>
                                                Your breakdown location
                                            </Popup>
                                        </Marker>
                                    )}

                                    {providerPosition && customerPosition && (
                                        <Polyline
                                            positions={[
                                                providerPosition,
                                                customerPosition
                                            ]}
                                            pathOptions={{
                                                color: "#078b59",
                                                weight: 4,
                                                dashArray: "9 8"
                                            }}
                                        />
                                    )}
                                </MapContainer>

                                {!providerPosition && (
                                    <div className="customer-map-overlay">
                                        <Navigation size={30} />
                                        <h3>Waiting for provider location</h3>
                                        <p>
                                            The map will update when your
                                            provider starts sharing GPS.
                                        </p>
                                    </div>
                                )}
                            </div>

                            <div className="customer-map-legend">
                                <div>
                                    <span className="customer-legend-dot provider" />
                                    Service provider
                                </div>

                                <div>
                                    <span className="customer-legend-dot breakdown" />
                                    Your breakdown location
                                </div>
                            </div>
                        </div>

                        <div className="customer-tracking-sidebar">
                            <div className="customer-tracking-info-card">
                                <div className="customer-info-heading">
                                    <div className="customer-info-icon">
                                        <Radio size={20} />
                                    </div>

                                    <div>
                                        <h2>Tracking Status</h2>
                                        <p>Current service progress</p>
                                    </div>
                                </div>

                                <div className="customer-tracking-status">
                                    <span
                                        className={`customer-status-indicator ${
                                            trackingStatus === "sharing" ||
                                            trackingStatus === "arrived"
                                                ? "active"
                                                : ""
                                        }`}
                                    />

                                    <strong>
                                        {trackingStatus === "sharing"
                                            ? "Provider is on the way"
                                            : trackingStatus === "arrived"
                                                ? "Provider has arrived"
                                                : trackingStatus === "stopped"
                                                    ? "Location sharing stopped"
                                                    : "Waiting for provider"}
                                    </strong>
                                </div>

                                <div className="customer-socket-status">
                                    <span
                                        className={
                                            socketConnected
                                                ? "connected"
                                                : ""
                                        }
                                    />
                                    {socketConnected
                                        ? "Connected to live service"
                                        : "Connecting to live service"}
                                </div>

                                <div className="customer-last-updated">
                                    <Clock size={15} />
                                    Last location update: {formatUpdatedTime()}
                                </div>

                                {trackingStatus === "arrived" && (
                                    <div className="customer-arrived-notice">
                                        <CheckCircle size={20} />
                                        Your service provider has arrived at
                                        your location.
                                    </div>
                                )}
                            </div>

                            <div className="customer-tracking-info-card">
                                <div className="customer-info-heading">
                                    <div className="customer-info-icon orange">
                                        <UserRound size={20} />
                                    </div>

                                    <div>
                                        <h2>Service Provider</h2>
                                        <p>Your assigned provider</p>
                                    </div>
                                </div>

                                <div className="customer-provider-name">
                                    {providerName}
                                </div>

                                {providerPhone && (
                                    <a
                                        href={`tel:${providerPhone}`}
                                        className="customer-provider-phone"
                                    >
                                        <Phone size={17} />
                                        {providerPhone}
                                    </a>
                                )}
                            </div>

                            <div className="customer-tracking-info-card">
                                <div className="customer-info-heading">
                                    <div className="customer-info-icon orange">
                                        <MapPin size={20} />
                                    </div>

                                    <div>
                                        <h2>Breakdown Location</h2>
                                        <p>Your registered location</p>
                                    </div>
                                </div>

                                <p className="customer-breakdown-address">
                                    {booking.location?.address ||
                                        "Address not available"}
                                </p>
                            </div>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
}

export default CustomerLiveTracking;

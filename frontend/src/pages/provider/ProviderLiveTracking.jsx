
import { useCallback, useEffect, useRef, useState } from "react";
import {
    MapPin,
    Navigation,
    Play,
    Square,
    CheckCircle,
    RefreshCw,
    AlertCircle,
    LoaderCircle,
    Car,
    UserRound,
    Clock,
    Phone
} from "lucide-react";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import { io } from "socket.io-client";
import { useAuth } from "../../context/AuthContext";
import api from "../../services/api";
import "leaflet/dist/leaflet.css";
import "./ProviderLiveTracking.css";

const socketUrl = (
    import.meta.env.VITE_API_URL || "http://localhost:5000/api"
).replace(/\/api\/?$/, "");

const createMarkerIcon = (className) =>
    L.divIcon({
        className: "tracking-marker-wrapper",
        html: `<div class="tracking-marker ${className}"></div>`,
        iconSize: [24, 24],
        iconAnchor: [12, 12]
    });

const providerIcon = createMarkerIcon("provider-marker");
const customerIcon = createMarkerIcon("customer-marker");

function MapUpdater({ center }) {
    const map = useMap();

    useEffect(() => {
        if (center?.[0] && center?.[1]) {
            map.setView(center, 15);
        }
    }, [center, map]);

    return null;
}

function getCoordinates(location) {
    const coordinates = location?.coordinates;

    if (
        !Array.isArray(coordinates) ||
        coordinates.length < 2
    ) {
        return null;
    }

    const [longitude, latitude] = coordinates;

    if (
        !Number.isFinite(latitude) ||
        !Number.isFinite(longitude)
    ) {
        return null;
    }

    return [latitude, longitude];
}

function getCurrentPosition() {
    return new Promise((resolve, reject) => {
        if (!navigator.geolocation) {
            reject(new Error("Your browser does not support GPS location."));
            return;
        }

        navigator.geolocation.getCurrentPosition(
            resolve,
            reject,
            {
                enableHighAccuracy: true,
                timeout: 15000,
                maximumAge: 0
            }
        );
    });
}

function ProviderLiveTracking() {
    const { token } = useAuth();

    const [bookings, setBookings] = useState([]);
    const [selectedBookingId, setSelectedBookingId] = useState("");
    const [providerPosition, setProviderPosition] = useState(null);
    const [loading, setLoading] = useState(true);
    const [starting, setStarting] = useState(false);
    const [stopping, setStopping] = useState(false);
    const [markingArrived, setMarkingArrived] = useState(false);
    const [tracking, setTracking] = useState(false);
    const [trackingStatus, setTrackingStatus] = useState("inactive");
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [socketConnected, setSocketConnected] = useState(false);

    const watchIdRef = useRef(null);
    const socketRef = useRef(null);
    const lastSentAtRef = useRef(0);

    const selectedBooking = bookings.find(
        (booking) => booking._id === selectedBookingId
    );

    const customerPosition = getCoordinates(selectedBooking?.location);

    const mapCenter =
        providerPosition ||
        customerPosition ||
        [7.8731, 80.7718];

    const fetchBookings = useCallback(async () => {
        setLoading(true);
        setError("");

        try {
            const response = await api.get("/bookings/provider/requests");

            const allBookings =
                response.data.bookings ||
                response.data.data?.bookings ||
                [];

            const eligibleBookings = allBookings.filter((booking) => {
                const accepted =
                    booking.providerResponse === "accepted" ||
                    booking.status === "accepted" ||
                    booking.status === "on_the_way";

                return (
                    accepted &&
                    ["accepted", "on_the_way"].includes(booking.status) &&
                    booking.status !== "completed" &&
                    booking.status !== "cancelled"
                );
            });

            setBookings(eligibleBookings);

            setSelectedBookingId((current) => {
                if (
                    current &&
                    eligibleBookings.some((booking) => booking._id === current)
                ) {
                    return current;
                }

                return eligibleBookings[0]?._id || "";
            });
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to load your accepted bookings."
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchBookings();
    }, [fetchBookings]);

    useEffect(() => {
        if (!token || !selectedBookingId) return;

        const socket = io(socketUrl, {
            auth: { token },
            transports: ["websocket", "polling"]
        });

        socketRef.current = socket;

        socket.on("connect", () => {
            setSocketConnected(true);

            socket.emit(
                "join-booking-tracking",
                { bookingId: selectedBookingId },
                (response) => {
                    if (response?.success === false) {
                        setError(
                            response.message || "Unable to join tracking room."
                        );
                    }
                }
            );
        });

        socket.on("disconnect", () => {
            setSocketConnected(false);
        });

        socket.on("connect_error", () => {
            setSocketConnected(false);
        });

        return () => {
            socket.disconnect();
            socketRef.current = null;
            setSocketConnected(false);
        };
    }, [token, selectedBookingId]);

    const stopGpsWatch = () => {
        if (watchIdRef.current !== null) {
            navigator.geolocation.clearWatch(watchIdRef.current);
            watchIdRef.current = null;
        }
    };

    useEffect(() => {
        return () => {
            stopGpsWatch();
        };
    }, []);

    const startGpsWatch = (bookingId) => {
        if (!navigator.geolocation) {
            setError("Your browser does not support GPS location.");
            return;
        }

        stopGpsWatch();
        lastSentAtRef.current = Date.now();

        watchIdRef.current = navigator.geolocation.watchPosition(
            async (position) => {
                const latitude = position.coords.latitude;
                const longitude = position.coords.longitude;

                setProviderPosition([latitude, longitude]);

                const now = Date.now();

                if (now - lastSentAtRef.current < 5000) {
                    return;
                }

                lastSentAtRef.current = now;

                try {
                    await api.patch("/providers/tracking/location", {
                        bookingId,
                        latitude,
                        longitude,
                        accuracy: position.coords.accuracy,
                        heading: position.coords.heading,
                        speed: position.coords.speed
                    });
                } catch (err) {
                    console.error(
                        "Location update failed:",
                        err.response?.data || err.message
                    );
                }
            },
            (geoError) => {
                setError(
                    geoError.message ||
                    "Unable to access your current GPS location."
                );
            },
            {
                enableHighAccuracy: true,
                maximumAge: 3000,
                timeout: 15000
            }
        );
    };

    const handleStartTracking = async () => {
        if (!selectedBookingId) {
            setError("Please select an accepted booking first.");
            return;
        }

        setStarting(true);
        setError("");
        setSuccess("");

        try {
            const position = await getCurrentPosition();

            const latitude = position.coords.latitude;
            const longitude = position.coords.longitude;

            await api.post("/providers/tracking/start", {
                bookingId: selectedBookingId,
                latitude,
                longitude,
                accuracy: position.coords.accuracy,
                heading: position.coords.heading,
                speed: position.coords.speed
            });

            setProviderPosition([latitude, longitude]);
            setTracking(true);
            setTrackingStatus("sharing");

            startGpsWatch(selectedBookingId);

            setSuccess("Live location sharing started successfully.");
        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.message ||
                "Unable to start live location sharing."
            );
        } finally {
            setStarting(false);
        }
    };

    const handleStopTracking = async () => {
        if (!selectedBookingId) return;

        setStopping(true);
        setError("");
        setSuccess("");

        try {
            await api.patch("/providers/tracking/stop", {
                bookingId: selectedBookingId
            });

            stopGpsWatch();
            setTracking(false);
            setTrackingStatus("stopped");

            setSuccess("Live location sharing stopped.");
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to stop live tracking."
            );
        } finally {
            setStopping(false);
        }
    };

    const handleMarkArrived = async () => {
        if (!selectedBookingId) return;

        setMarkingArrived(true);
        setError("");
        setSuccess("");

        try {
            await api.patch("/providers/tracking/arrived", {
                bookingId: selectedBookingId
            });

            stopGpsWatch();
            setTracking(false);
            setTrackingStatus("arrived");

            setSuccess("You have been marked as arrived.");
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to mark arrival."
            );
        } finally {
            setMarkingArrived(false);
        }
    };

    const formatStatus = (status) => {
        if (status === "on_the_way") return "On the way";
        if (status === "in_progress") return "In progress";

        return status
            ? status.replaceAll("_", " ")
            : "Unknown";
    };

    return (
        <div className="provider-tracking-page">
            <div className="provider-tracking-header">
                <div>
                    <span className="tracking-eyebrow">
                        PROVIDER LOCATION SERVICE
                    </span>

                    <h1>Live Location Tracking</h1>

                    <p>
                        Share your real-time location with your customer
                        while travelling to their breakdown location.
                    </p>
                </div>

                <button
                    className="tracking-refresh-btn"
                    onClick={fetchBookings}
                    disabled={loading}
                >
                    <RefreshCw size={17} className={loading ? "tracking-spin" : ""} />
                    Refresh Bookings
                </button>
            </div>

            {error && (
                <div className="tracking-alert tracking-alert-error">
                    <AlertCircle size={19} />
                    <span>{error}</span>
                </div>
            )}

            {success && (
                <div className="tracking-alert tracking-alert-success">
                    <CheckCircle size={19} />
                    <span>{success}</span>
                </div>
            )}

            <div className="tracking-content-grid">
                <div className="tracking-sidebar">
                    <div className="tracking-panel">
                        <div className="tracking-panel-heading">
                            <div className="tracking-heading-icon">
                                <Car size={20} />
                            </div>

                            <div>
                                <h2>Accepted Bookings</h2>
                                <p>Select a booking to start tracking.</p>
                            </div>
                        </div>

                        {loading ? (
                            <div className="tracking-empty">
                                <LoaderCircle className="tracking-spin" size={28} />
                                <p>Loading bookings...</p>
                            </div>
                        ) : bookings.length === 0 ? (
                            <div className="tracking-empty">
                                <MapPin size={32} />
                                <h3>No accepted bookings</h3>
                                <p>
                                    Accepted customer bookings will appear here.
                                </p>
                            </div>
                        ) : (
                            <div className="tracking-booking-list">
                                {bookings.map((booking) => (
                                    <button
                                        key={booking._id}
                                        className={`tracking-booking-item ${
                                            selectedBookingId === booking._id
                                                ? "active"
                                                : ""
                                        }`}
                                        onClick={() => {
                                            if (tracking) return;

                                            setSelectedBookingId(booking._id);
                                            setError("");
                                            setSuccess("");
                                            setProviderPosition(null);
                                            setTrackingStatus("inactive");
                                        }}
                                        disabled={tracking}
                                    >
                                        <div className="tracking-booking-top">
                                            <strong>
                                                {booking.bookingNumber || "Booking"}
                                            </strong>

                                            <span className="tracking-status-tag">
                                                {formatStatus(booking.status)}
                                            </span>
                                        </div>

                                        <div className="tracking-booking-customer">
                                            <UserRound size={15} />
                                            {booking.customer?.name ||
                                                booking.customerName ||
                                                "Customer"}
                                        </div>

                                        <div className="tracking-booking-vehicle">
                                            <Car size={15} />
                                            {booking.vehicle?.vehicleType ||
                                                booking.vehicleType ||
                                                "Vehicle"}
                                        </div>
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    {selectedBooking && (
                        <div className="tracking-panel tracking-customer-panel">
                            <div className="tracking-panel-heading">
                                <div className="tracking-heading-icon orange">
                                    <UserRound size={20} />
                                </div>

                                <div>
                                    <h2>Customer Details</h2>
                                    <p>Selected booking information</p>
                                </div>
                            </div>

                            <div className="tracking-detail-row">
                                <UserRound size={17} />
                                <span>
                                    {selectedBooking.customer?.name ||
                                        selectedBooking.customerName ||
                                        "Customer"}
                                </span>
                            </div>

                            <div className="tracking-detail-row">
                                <Phone size={17} />
                                <span>
                                    {selectedBooking.customer?.phone ||
                                        selectedBooking.customerPhone ||
                                        selectedBooking.phone ||
                                        "Not available"}
                                </span>
                            </div>

                            <div className="tracking-detail-row">
                                <MapPin size={17} />
                                <span>
                                    {selectedBooking.location?.address ||
                                        "Location not available"}
                                </span>
                            </div>

                            <div className="tracking-detail-row">
                                <Clock size={17} />
                                <span>
                                    {formatStatus(selectedBooking.status)}
                                </span>
                            </div>
                        </div>
                    )}

                    <div className="tracking-panel tracking-controls-panel">
                        <div className="tracking-panel-heading">
                            <div className="tracking-heading-icon">
                                <Navigation size={20} />
                            </div>

                            <div>
                                <h2>Tracking Controls</h2>
                                <p>Manage your GPS location sharing.</p>
                            </div>
                        </div>

                        <div className="tracking-live-status">
                            <span
                                className={`tracking-live-indicator ${
                                    tracking ? "active" : ""
                                }`}
                            />

                            <span>
                                {trackingStatus === "arrived"
                                    ? "Arrived at customer location"
                                    : tracking
                                        ? "Live location sharing"
                                        : trackingStatus === "stopped"
                                            ? "Location sharing stopped"
                                            : "Location sharing inactive"}
                            </span>
                        </div>

                        <div className="tracking-socket-status">
                            <span
                                className={`tracking-socket-dot ${
                                    socketConnected ? "connected" : ""
                                }`}
                            />
                            {socketConnected
                                ? "Live connection established"
                                : "Connecting to live service..."}
                        </div>

                        {!tracking && trackingStatus !== "arrived" && (
                            <button
                                className="tracking-action-btn start"
                                onClick={handleStartTracking}
                                disabled={!selectedBookingId || starting || loading}
                            >
                                {starting ? (
                                    <LoaderCircle size={18} className="tracking-spin" />
                                ) : (
                                    <Play size={18} />
                                )}
                                {starting ? "Starting..." : "Start GPS Sharing"}
                            </button>
                        )}

                        {tracking && (
                            <>
                                <button
                                    className="tracking-action-btn arrived"
                                    onClick={handleMarkArrived}
                                    disabled={markingArrived}
                                >
                                    {markingArrived ? (
                                        <LoaderCircle size={18} className="tracking-spin" />
                                    ) : (
                                        <CheckCircle size={18} />
                                    )}
                                    {markingArrived
                                        ? "Updating..."
                                        : "Mark as Arrived"}
                                </button>

                                <button
                                    className="tracking-action-btn stop"
                                    onClick={handleStopTracking}
                                    disabled={stopping}
                                >
                                    {stopping ? (
                                        <LoaderCircle size={18} className="tracking-spin" />
                                    ) : (
                                        <Square size={17} />
                                    )}
                                    {stopping
                                        ? "Stopping..."
                                        : "Stop GPS Sharing"}
                                </button>
                            </>
                        )}

                        {trackingStatus === "arrived" && (
                            <div className="tracking-arrived-message">
                                <CheckCircle size={19} />
                                Arrival successfully notified.
                            </div>
                        )}

                        <p className="tracking-control-note">
                            GPS sharing requires location permission in your browser.
                            Keep this page open while sharing your location.
                        </p>
                    </div>
                </div>

                <div className="tracking-map-panel">
                    <div className="tracking-map-heading">
                        <div>
                            <h2>Live Tracking Map</h2>
                            <p>
                                Provider and customer locations
                            </p>
                        </div>

                        <span
                            className={`tracking-map-badge ${
                                tracking ? "active" : ""
                            }`}
                        >
                            <span />
                            {tracking ? "LIVE" : "MAP"}
                        </span>
                    </div>

                    <div className="tracking-map">
                        <MapContainer
                            center={mapCenter}
                            zoom={13}
                            scrollWheelZoom
                            className="tracking-leaflet-map"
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
                                    <Popup>Your current location</Popup>
                                </Marker>
                            )}

                            {customerPosition && (
                                <Marker
                                    position={customerPosition}
                                    icon={customerIcon}
                                >
                                    <Popup>Customer breakdown location</Popup>
                                </Marker>
                            )}
                        </MapContainer>

                        {!selectedBooking && !loading && (
                            <div className="tracking-map-empty">
                                <MapPin size={32} />
                                <h3>Select a booking</h3>
                                <p>
                                    Choose an accepted booking to view its location.
                                </p>
                            </div>
                        )}
                    </div>

                    <div className="tracking-map-legend">
                        <div>
                            <span className="legend-dot provider" />
                            Provider location
                        </div>

                        <div>
                            <span className="legend-dot customer" />
                            Customer location
                        </div>
                    </div>

                    {providerPosition && (
                        <div className="tracking-coordinates">
                            <MapPin size={16} />
                            Your GPS: {providerPosition[0].toFixed(6)},{" "}
                            {providerPosition[1].toFixed(6)}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

export default ProviderLiveTracking;

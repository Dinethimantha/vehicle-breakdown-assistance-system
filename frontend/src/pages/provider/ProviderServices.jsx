
import { useEffect, useState } from "react";
import {
    Building2,
    Clock3,
    MapPin,
    RefreshCw,
    Save,
    ShieldCheck,
    Wrench,
    CarFront,
    Phone,
    CheckCircle2,
    AlertCircle
} from "lucide-react";

import api from "../../services/api";
import "./ProviderServices.css";

const vehicleOptions = [
    { value: "car", label: "Car" },
    { value: "van", label: "Van" },
    { value: "bike", label: "Motorbike" },
    { value: "three_wheeler", label: "Three Wheeler" },
    { value: "lorry", label: "Lorry" },
    { value: "bus", label: "Bus" },
    { value: "other", label: "Other" }
];

const serviceOptions = [
    { value: "towing", label: "Vehicle Towing" },
    { value: "battery_jump_start", label: "Battery Jump Start" },
    { value: "tyre_repair", label: "Tyre Repair" },
    { value: "fuel_delivery", label: "Fuel Delivery" },
    { value: "engine_repair", label: "Engine Repair" },
    { value: "mechanical_repair", label: "Mechanical Repair" },
    { value: "electrical_repair", label: "Electrical Repair" },
    { value: "lockout_assistance", label: "Lockout Assistance" },
    { value: "other", label: "Other Services" }
];

const initialForm = {
    businessName: "",
    description: "",
    vehicleTypes: [],
    services: [],
    address: "",
    latitude: "",
    longitude: "",
    serviceRadius: 20,
    contactNumber: "",
    operatingHours: {
        start: "08:00",
        end: "18:00"
    }
};

function ProviderServices() {
    const [formData, setFormData] = useState(initialForm);
    const [available, setAvailable] = useState(false);
    const [profileExists, setProfileExists] = useState(false);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [availabilityLoading, setAvailabilityLoading] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const fetchProfile = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await api.get("/providers/profile");
            const profile = response.data.provider || response.data.profile;

            if (!profile) {
                setProfileExists(false);
                return;
            }

            const coordinates = profile.location?.coordinates || [];

            setFormData({
                businessName: profile.businessName || "",
                description: profile.description || "",
                vehicleTypes: profile.vehicleTypes || [],
                services: profile.services || [],
                address: profile.address || "",
                latitude: coordinates[1] ?? "",
                longitude: coordinates[0] ?? "",
                serviceRadius: profile.serviceRadius ?? 20,
                contactNumber: profile.contactNumber || "",
                operatingHours: {
                    start: profile.operatingHours?.start || "08:00",
                    end: profile.operatingHours?.end || "18:00"
                }
            });

            setAvailable(Boolean(profile.isAvailable));
            setProfileExists(true);
        } catch (err) {
            if (err.response?.status === 404) {
                setProfileExists(false);
            } else {
                setError(
                    err.response?.data?.message ||
                    "Unable to load your service profile."
                );
            }
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchProfile();
    }, []);

    const handleInputChange = (event) => {
        const { name, value } = event.target;

        setFormData((previous) => ({
            ...previous,
            [name]: value
        }));
    };

    const handleOperatingHoursChange = (event) => {
        const { name, value } = event.target;

        setFormData((previous) => ({
            ...previous,
            operatingHours: {
                ...previous.operatingHours,
                [name]: value
            }
        }));
    };

    const handleArrayChange = (field, value) => {
        setFormData((previous) => {
            const currentValues = previous[field];

            return {
                ...previous,
                [field]: currentValues.includes(value)
                    ? currentValues.filter((item) => item !== value)
                    : [...currentValues, value]
            };
        });
    };

    const handleSave = async (event) => {
        event.preventDefault();

        setError("");
        setSuccess("");

        if (!formData.vehicleTypes.length) {
            setError("Please select at least one supported vehicle type.");
            return;
        }

        if (!formData.services.length) {
            setError("Please select at least one service.");
            return;
        }

        const latitude = Number(formData.latitude);
        const longitude = Number(formData.longitude);
        const radius = Number(formData.serviceRadius);

        if (
            formData.latitude === "" ||
            formData.longitude === "" ||
            !Number.isFinite(latitude) ||
            !Number.isFinite(longitude) ||
            latitude < -90 ||
            latitude > 90 ||
            longitude < -180 ||
            longitude > 180
        ) {
            setError("Please enter valid GPS coordinates.");
            return;
        }

        if (!Number.isFinite(radius) || radius < 1 || radius > 200) {
            setError("Service radius must be between 1 and 200 km.");
            return;
        }

        try {
            setSaving(true);

            const payload = {
                ...formData,
                latitude,
                longitude,
                serviceRadius: radius
            };

            const response = await api.post("/providers/profile", payload);

            setProfileExists(true);
            setSuccess(
                response.data.message || "Service profile saved successfully."
            );

            await fetchProfile();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to save your service profile."
            );
        } finally {
            setSaving(false);
        }
    };

    const handleAvailability = async (checked) => {
        setError("");
        setSuccess("");

        try {
            setAvailabilityLoading(true);

            const response = await api.patch("/providers/availability", {
                isAvailable: checked
            });

            setAvailable(checked);
            setSuccess(
                response.data.message || "Availability updated successfully."
            );
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to update availability."
            );
        } finally {
            setAvailabilityLoading(false);
        }
    };

    const handleUseCurrentLocation = () => {
        if (!navigator.geolocation) {
            setError("Geolocation is not supported by this browser.");
            return;
        }

        setError("");
        setSuccess("");

        navigator.geolocation.getCurrentPosition(
            (position) => {
                setFormData((previous) => ({
                    ...previous,
                    latitude: position.coords.latitude.toFixed(7),
                    longitude: position.coords.longitude.toFixed(7)
                }));

                setSuccess("Current location detected successfully.");
            },
            () => {
                setError(
                    "Unable to detect your location. Please allow location access."
                );
            },
            {
                enableHighAccuracy: true,
                timeout: 15000
            }
        );
    };

    if (loading) {
        return (
            <div className="provider-services-loading">
                <div className="provider-services-spinner"></div>
                <p>Loading service profile...</p>
            </div>
        );
    }

    return (
        <div className="provider-services-page">
            <div className="provider-services-heading">
                <div>
                    <span className="provider-services-eyebrow">
                        PROVIDER WORKSPACE
                    </span>
                    <h1>My Services</h1>
                    <p>Manage your business information and roadside assistance services.</p>
                </div>

                <button
                    type="button"
                    className="services-refresh-button"
                    onClick={fetchProfile}
                    disabled={loading}
                >
                    <RefreshCw size={17} />
                    Refresh
                </button>
            </div>

            {error && (
                <div className="services-alert services-alert-error">
                    <AlertCircle size={19} />
                    <span>{error}</span>
                    <button type="button" onClick={() => setError("")}>×</button>
                </div>
            )}

            {success && (
                <div className="services-alert services-alert-success">
                    <CheckCircle2 size={19} />
                    <span>{success}</span>
                    <button type="button" onClick={() => setSuccess("")}>×</button>
                </div>
            )}

            <div className="services-availability-card">
                <div className="services-availability-info">
                    <div className="services-availability-icon">
                        <ShieldCheck size={25} />
                    </div>
                    <div>
                        <h3>Service Availability</h3>
                        <p>
                            {available
                                ? "Your business is currently available for customer requests."
                                : "Your business is currently unavailable for new requests."}
                        </p>
                    </div>
                </div>

                <label className="services-switch">
                    <input
                        type="checkbox"
                        checked={available}
                        disabled={!profileExists || availabilityLoading}
                        onChange={(event) =>
                            handleAvailability(event.target.checked)
                        }
                    />
                    <span className="services-switch-slider"></span>
                </label>
            </div>

            {!profileExists && (
                <div className="services-profile-notice">
                    <AlertCircle size={18} />
                    Complete your business profile to make your services available.
                </div>
            )}

            <form className="provider-services-form" onSubmit={handleSave}>
                <section className="services-form-section">
                    <div className="services-section-heading">
                        <div className="services-section-icon">
                            <Building2 size={21} />
                        </div>
                        <div>
                            <h2>Business Information</h2>
                            <p>Enter your business details.</p>
                        </div>
                    </div>

                    <div className="services-form-grid">
                        <div className="services-form-group">
                            <label>Business Name *</label>
                            <input
                                type="text"
                                name="businessName"
                                value={formData.businessName}
                                onChange={handleInputChange}
                                placeholder="Enter your business name"
                                required
                            />
                        </div>

                        <div className="services-form-group">
                            <label>Contact Number *</label>
                            <input
                                type="tel"
                                name="contactNumber"
                                value={formData.contactNumber}
                                onChange={handleInputChange}
                                placeholder="07XXXXXXXX"
                                required
                            />
                        </div>

                        <div className="services-form-group services-form-full">
                            <label>Business Description *</label>
                            <textarea
                                name="description"
                                value={formData.description}
                                onChange={handleInputChange}
                                placeholder="Describe your business and experience..."
                                rows="4"
                                required
                            />
                        </div>

                        <div className="services-form-group services-form-full">
                            <label>Business Address *</label>
                            <textarea
                                name="address"
                                value={formData.address}
                                onChange={handleInputChange}
                                placeholder="Enter your complete business address"
                                rows="3"
                                required
                            />
                        </div>
                    </div>
                </section>

                <section className="services-form-section">
                    <div className="services-section-heading">
                        <div className="services-section-icon">
                            <CarFront size={21} />
                        </div>
                        <div>
                            <h2>Supported Vehicle Types</h2>
                            <p>Select the vehicles you can provide assistance for.</p>
                        </div>
                    </div>

                    <div className="services-option-grid">
                        {vehicleOptions.map((vehicle) => (
                            <label className="services-option-card" key={vehicle.value}>
                                <input
                                    type="checkbox"
                                    checked={formData.vehicleTypes.includes(vehicle.value)}
                                    onChange={() =>
                                        handleArrayChange("vehicleTypes", vehicle.value)
                                    }
                                />
                                <span className="services-option-check">
                                    <CheckCircle2 size={17} />
                                </span>
                                <span>{vehicle.label}</span>
                            </label>
                        ))}
                    </div>
                </section>

                <section className="services-form-section">
                    <div className="services-section-heading">
                        <div className="services-section-icon">
                            <Wrench size={21} />
                        </div>
                        <div>
                            <h2>Available Services</h2>
                            <p>Select the roadside assistance services you provide.</p>
                        </div>
                    </div>

                    <div className="services-option-grid">
                        {serviceOptions.map((service) => (
                            <label className="services-option-card" key={service.value}>
                                <input
                                    type="checkbox"
                                    checked={formData.services.includes(service.value)}
                                    onChange={() =>
                                        handleArrayChange("services", service.value)
                                    }
                                />
                                <span className="services-option-check">
                                    <CheckCircle2 size={17} />
                                </span>
                                <span>{service.label}</span>
                            </label>
                        ))}
                    </div>
                </section>

                <section className="services-form-section">
                    <div className="services-section-heading">
                        <div className="services-section-icon">
                            <MapPin size={21} />
                        </div>
                        <div>
                            <h2>Service Location</h2>
                            <p>Set your business GPS location and service coverage.</p>
                        </div>
                    </div>

                    <div className="services-location-action">
                        <button
                            type="button"
                            className="services-location-button"
                            onClick={handleUseCurrentLocation}
                        >
                            <MapPin size={17} />
                            Use My Current Location
                        </button>
                        <span>Allow location access when your browser asks.</span>
                    </div>

                    <div className="services-form-grid">
                        <div className="services-form-group">
                            <label>Latitude *</label>
                            <input
                                type="number"
                                name="latitude"
                                step="any"
                                value={formData.latitude}
                                onChange={handleInputChange}
                                placeholder="Example: 6.9271"
                                required
                            />
                        </div>

                        <div className="services-form-group">
                            <label>Longitude *</label>
                            <input
                                type="number"
                                name="longitude"
                                step="any"
                                value={formData.longitude}
                                onChange={handleInputChange}
                                placeholder="Example: 79.8612"
                                required
                            />
                        </div>

                        <div className="services-form-group">
                            <label>Service Radius (km) *</label>
                            <input
                                type="number"
                                name="serviceRadius"
                                min="1"
                                max="200"
                                value={formData.serviceRadius}
                                onChange={handleInputChange}
                                required
                            />
                            <small>Maximum coverage radius: 200 km.</small>
                        </div>
                    </div>
                </section>

                <section className="services-form-section">
                    <div className="services-section-heading">
                        <div className="services-section-icon">
                            <Clock3 size={21} />
                        </div>
                        <div>
                            <h2>Operating Hours</h2>
                            <p>Set your normal business operating hours.</p>
                        </div>
                    </div>

                    <div className="services-form-grid">
                        <div className="services-form-group">
                            <label>Opening Time</label>
                            <input
                                type="time"
                                name="start"
                                value={formData.operatingHours.start}
                                onChange={handleOperatingHoursChange}
                            />
                        </div>

                        <div className="services-form-group">
                            <label>Closing Time</label>
                            <input
                                type="time"
                                name="end"
                                value={formData.operatingHours.end}
                                onChange={handleOperatingHoursChange}
                            />
                        </div>
                    </div>
                </section>

                <div className="services-form-footer">
                    <p>
                        <ShieldCheck size={16} />
                        Your service information will be used to match nearby customers.
                    </p>

                    <button
                        type="submit"
                        className="services-save-button"
                        disabled={saving}
                    >
                        <Save size={18} />
                        {saving ? "Saving..." : "Save Service Profile"}
                    </button>
                </div>
            </form>
        </div>
    );
}

export default ProviderServices;

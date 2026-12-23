
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
    ArrowRight,
    MapPin,
    ShieldCheck,
    Clock3,
    Truck,
    BatteryCharging,
    Wrench,
    Fuel,
    CircleCheck,
    Navigation,
    Headset,
    Search,
    ChevronRight,
    Zap,
    CheckCircle2,
    UserRound,
    UserPlus,
    LogIn,
    ArrowUpRight,
    CarFront,
    Star,
    Store,
    LoaderCircle,
    AlertCircle,
    SlidersHorizontal
} from "lucide-react";

import RepairHero from "../components/common/RepairHero";
import api from "../services/api";

const services = [
    {
        icon: Truck,
        title: "Vehicle Towing",
        description: "Get reliable towing assistance when your vehicle cannot continue its journey.",
        color: "green",
        tag: "Roadside Recovery"
    },
    {
        icon: BatteryCharging,
        title: "Battery Assistance",
        description: "Get help with dead batteries and unexpected starting problems.",
        color: "orange",
        tag: "Quick Support"
    },
    {
        icon: Wrench,
        title: "Tyre Repair",
        description: "Find nearby professionals to help with punctures and tyre problems.",
        color: "purple",
        tag: "Expert Assistance"
    },
    {
        icon: Fuel,
        title: "Fuel Delivery",
        description: "Get emergency fuel delivery when you run out of fuel on the road.",
        color: "yellow",
        tag: "Emergency Help"
    }
];

const steps = [
    {
        number: "01",
        icon: MapPin,
        title: "Share Your Location",
        description: "Allow location access or enter your current location to find nearby assistance."
    },
    {
        number: "02",
        icon: Search,
        title: "Find Nearby Providers",
        description: "Discover suitable service providers based on distance and available services."
    },
    {
        number: "03",
        icon: Headset,
        title: "Request Assistance",
        description: "Choose a provider and send your booking request without creating an account."
    },
    {
        number: "04",
        icon: CircleCheck,
        title: "Get Back on the Road",
        description: "Track your booking and receive the assistance you need."
    }
];

const benefits = [
    "No customer registration required",
    "Find nearby service providers",
    "Location-based provider discovery",
    "View provider ratings and reviews",
    "Track your assistance request",
    "Verified service provider accounts"
];

const serviceLabels = {
    towing: "Vehicle Towing",
    battery_jump_start: "Battery Assistance",
    tyre_repair: "Tyre Repair",
    fuel_delivery: "Fuel Delivery",
    engine_repair: "Engine Repair",
    mechanical_repair: "Mechanical Repair",
    electrical_repair: "Electrical Repair",
    lockout_assistance: "Lockout Assistance",
    other: "Other Services"
};

const vehicleLabels = {
    car: "Car",
    van: "Van",
    bike: "Motorcycle",
    three_wheeler: "Three Wheeler",
    lorry: "Lorry",
    bus: "Bus",
    other: "Other Vehicles"
};

const formatLabel = (value) => {
    return value
        ?.split("_")
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(" ");
};

function Home() {
    const [providers, setProviders] = useState([]);
    const [providersLoading, setProvidersLoading] = useState(true);
    const [providersError, setProvidersError] = useState("");

    const [providerSearch, setProviderSearch] = useState("");
    const [selectedService, setSelectedService] = useState("all");
    const [selectedVehicle, setSelectedVehicle] = useState("all");
    const [availabilityFilter, setAvailabilityFilter] = useState("all");

    useEffect(() => {
        const fetchPublicProviders = async () => {
            try {
                setProvidersLoading(true);
                setProvidersError("");

                const response = await api.get("/providers/public");

                setProviders(response.data.providers || []);
            } catch (error) {
                console.error("Fetch Public Providers Error:", error);

                setProvidersError(
                    error.response?.data?.message ||
                    "Unable to load registered service providers."
                );
            } finally {
                setProvidersLoading(false);
            }
        };

        fetchPublicProviders();
    }, []);

    const availableServices = [
        ...new Set(
            providers.flatMap((provider) => provider.services || [])
        )
    ].sort();

    const availableVehicles = [
        ...new Set(
            providers.flatMap((provider) => provider.vehicleTypes || [])
        )
    ].sort();

    const filteredProviders = providers.filter((provider) => {
        const search = providerSearch.trim().toLowerCase();

        const matchesSearch =
            !search ||
            provider.businessName?.toLowerCase().includes(search) ||
            provider.address?.toLowerCase().includes(search) ||
            provider.description?.toLowerCase().includes(search);

        const matchesService =
            selectedService === "all" ||
            provider.services?.includes(selectedService);

        const matchesVehicle =
            selectedVehicle === "all" ||
            provider.vehicleTypes?.includes(selectedVehicle);

        const matchesAvailability =
            availabilityFilter === "all" ||
            (availabilityFilter === "available" && provider.isAvailable) ||
            (availabilityFilter === "unavailable" && !provider.isAvailable);

        return (
            matchesSearch &&
            matchesService &&
            matchesVehicle &&
            matchesAvailability
        );
    });

    const hasActiveFilters =
        providerSearch.trim() !== "" ||
        selectedService !== "all" ||
        selectedVehicle !== "all" ||
        availabilityFilter !== "all";

    const clearProviderFilters = () => {
        setProviderSearch("");
        setSelectedService("all");
        setSelectedVehicle("all");
        setAvailabilityFilter("all");
    };

    useEffect(() => {
        const homePage = document.querySelector(".home-page");

        if (!homePage) return;

        const animatedElements = homePage.querySelectorAll(`
            .repair-hero-content,
            .repair-hero-visual,
            .customer-access-heading,
            .customer-access-card,
            .intro-item,
            .section-heading,
            .service-card,
            .provider-public-card,
            .step-card,
            .why-visual,
            .why-content,
            .provider-cta-content,
            .provider-cta-visual
        `);

        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            animatedElements.forEach((element) => {
                element.classList.add("home-animate-visible");
            });

            return;
        }

        animatedElements.forEach((element, index) => {
            element.classList.add("home-animate");
            element.style.setProperty(
                "--home-animation-delay",
                `${(index % 4) * 50}ms`
            );
        });

        if (!("IntersectionObserver" in window)) {
            animatedElements.forEach((element) => {
                element.classList.add("home-animate-visible");
            });

            return;
        }

        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add("home-animate-visible");
                        observer.unobserve(entry.target);
                    }
                });
            },
            {
                threshold: 0.12,
                rootMargin: "0px 0px -45px 0px"
            }
        );

        animatedElements.forEach((element) => observer.observe(element));

        return () => observer.disconnect();
    }, [providers, providersLoading]);

    return (
        <div className="home-page">

            <RepairHero />

            {/* Customer Access Section */}
            <section className="customer-access-section" id="customer-access">
                <div className="home-container">

                    <div className="customer-access-heading">
                        <span className="section-eyebrow">
                            WELCOME TO VEHICLEASSIST
                        </span>

                        <h2>
                            How Would You Like to
                            <span> Get Started?</span>
                        </h2>

                        <p>
                            Choose how you want to access our roadside assistance
                            services. Create an account or request help without
                            registration.
                        </p>
                    </div>

                    <div className="customer-access-grid">

                        <div className="customer-access-card">
                            <div className="customer-access-icon">
                                <LogIn size={27} />
                            </div>

                            <span className="customer-access-label">
                                EXISTING CUSTOMER
                            </span>

                            <h3>Customer Login</h3>

                            <p>
                                Already have an account? Sign in to manage your
                                bookings, track assistance and view your service
                                history.
                            </p>

                            <Link
                                to="/customer/login"
                                className="customer-access-button"
                            >
                                Login to Account
                                <ArrowUpRight size={18} />
                            </Link>
                        </div>

                        <div className="customer-access-card">
                            <div className="customer-access-icon">
                                <UserPlus size={27} />
                            </div>

                            <span className="customer-access-label">
                                NEW CUSTOMER
                            </span>

                            <h3>Create Customer Account</h3>

                            <p>
                                Register for a free account to manage your
                                assistance requests, receive notifications
                                and submit service reviews.
                            </p>

                            <Link
                                to="/customer/register"
                                className="customer-access-button"
                            >
                                Register Now
                                <ArrowUpRight size={18} />
                            </Link>
                        </div>

                        <div className="customer-access-card customer-guest-card">
                            <div className="customer-access-icon">
                                <UserRound size={27} />
                            </div>

                            <span className="customer-access-label">
                                NO ACCOUNT REQUIRED
                            </span>

                            <h3>Continue as Guest</h3>

                            <p>
                                Need emergency assistance? Request roadside
                                support without creating an account.
                            </p>

                            <Link
                                to="/book-assistance"
                                className="customer-access-button"
                            >
                                Continue as Guest
                                <ArrowUpRight size={18} />
                            </Link>
                        </div>

                    </div>
                </div>
            </section>

            {/* Intro Section */}
            <section className="home-intro">
                <div className="home-container intro-container">

                    <div className="intro-item">
                        <div className="intro-icon">
                            <MapPin size={23} />
                        </div>

                        <div>
                            <h3>Nearby Assistance</h3>
                            <p>Find providers around your location.</p>
                        </div>
                    </div>

                    <div className="intro-divider" />

                    <div className="intro-item">
                        <div className="intro-icon">
                            <ShieldCheck size={23} />
                        </div>

                        <div>
                            <h3>Verified Providers</h3>
                            <p>Connect with approved service providers.</p>
                        </div>
                    </div>

                    <div className="intro-divider" />

                    <div className="intro-item">
                        <div className="intro-icon">
                            <Clock3 size={23} />
                        </div>

                        <div>
                            <h3>Simple Booking</h3>
                            <p>Request assistance without registration.</p>
                        </div>
                    </div>

                </div>
            </section>

            {/* Services Section */}
            <section className="home-section services-section" id="services">
                <div className="home-container">

                    <div className="section-heading">
                        <span className="section-eyebrow">WHAT WE OFFER</span>

                        <h2>
                            Roadside Services
                            <span> When You Need Them</span>
                        </h2>

                        <p>
                            From unexpected breakdowns to urgent roadside problems,
                            find the right assistance for your vehicle.
                        </p>
                    </div>

                    <div className="services-grid">
                        {services.map((service, index) => {
                            const Icon = service.icon;

                            return (
                                <div
                                    className={`service-card service-card-${service.color}`}
                                    key={service.title}
                                >
                                    <div className="service-card-top">
                                        <span className="service-card-number">
                                            0{index + 1}
                                        </span>

                                        <span className="service-card-tag">
                                            {service.tag}
                                        </span>
                                    </div>

                                    <div className={`service-icon service-icon-${service.color}`}>
                                        <Icon size={28} strokeWidth={1.9} />
                                    </div>

                                    <h3>{service.title}</h3>
                                    <p>{service.description}</p>

                                    <Link
                                        to="/book-assistance"
                                        className="service-link"
                                    >
                                        Get Assistance
                                        <ArrowRight size={16} />
                                    </Link>
                                </div>
                            );
                        })}
                    </div>

                    <div className="services-bottom-link">
                        <Link to="/book-assistance">
                            Explore Assistance Services
                            <ChevronRight size={18} />
                        </Link>
                    </div>

                </div>
            </section>

            {/* Registered Service Providers */}
            <section
                className="home-section public-providers-section"
                id="registered-providers"
            >
                <div className="home-container">

                    <div className="section-heading">
                        <span className="section-eyebrow">
                            OUR SERVICE NETWORK
                        </span>

                        <h2>
                            Our Registered
                            <span> Service Providers</span>
                        </h2>

                        <p>
                            Meet the verified service providers who are part of
                            our roadside assistance network.
                        </p>
                    </div>

                    {providersLoading ? (
                        <div className="providers-loading">
                            <LoaderCircle
                                size={30}
                                className="providers-spinner"
                            />

                            <p>
                                Loading registered service providers...
                            </p>
                        </div>
                    ) : providersError ? (
                        <div className="providers-message providers-error">
                            <AlertCircle size={25} />

                            <h3>Unable to Load Providers</h3>

                            <p>{providersError}</p>
                        </div>
                    ) : providers.length === 0 ? (
                        <div className="providers-message providers-empty">
                            <Store size={34} />

                            <h3>No Registered Providers Yet</h3>

                            <p>
                                Our verified service provider network is growing.
                                Please check again soon.
                            </p>
                        </div>
                    ) : (
                        <>
                            {/* Provider Search and Filters */}
                            <div className="provider-filter-panel">

                                <div className="provider-search-box">
                                    <Search size={20} />

                                    <input
                                        type="text"
                                        placeholder="Search by business name, location..."
                                        value={providerSearch}
                                        onChange={(e) =>
                                            setProviderSearch(e.target.value)
                                        }
                                    />
                                </div>

                                <div className="provider-filter-controls">

                                    <div className="provider-filter-select">
                                        <label>Service Type</label>

                                        <select
                                            value={selectedService}
                                            onChange={(e) =>
                                                setSelectedService(e.target.value)
                                            }
                                        >
                                            <option value="all">
                                                All Services
                                            </option>

                                            {availableServices.map((service) => (
                                                <option
                                                    key={service}
                                                    value={service}
                                                >
                                                    {serviceLabels[service] ||
                                                        formatLabel(service)}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    <div className="provider-filter-select">
                                        <label>Vehicle Type</label>

                                        <select
                                            value={selectedVehicle}
                                            onChange={(e) =>
                                                setSelectedVehicle(e.target.value)
                                            }
                                        >
                                            <option value="all">
                                                All Vehicles
                                            </option>

                                            {availableVehicles.map((vehicle) => (
                                                <option
                                                    key={vehicle}
                                                    value={vehicle}
                                                >
                                                    {vehicleLabels[vehicle] ||
                                                        formatLabel(vehicle)}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    <div className="provider-filter-select">
                                        <label>Availability</label>

                                        <select
                                            value={availabilityFilter}
                                            onChange={(e) =>
                                                setAvailabilityFilter(e.target.value)
                                            }
                                        >
                                            <option value="all">
                                                All Providers
                                            </option>

                                            <option value="available">
                                                Available Now
                                            </option>

                                            <option value="unavailable">
                                                Unavailable
                                            </option>
                                        </select>
                                    </div>

                                    {hasActiveFilters && (
                                        <button
                                            type="button"
                                            className="provider-filter-reset"
                                            onClick={clearProviderFilters}
                                        >
                                            Clear Filters
                                        </button>
                                    )}

                                </div>

                                <div className="provider-filter-results">
                                    <div>
                                        <SlidersHorizontal size={17} />
                                        <span>Filtered Results</span>
                                    </div>

                                    <strong>
                                        {filteredProviders.length} of {providers.length} providers
                                    </strong>
                                </div>

                            </div>

                            {/* Provider Cards */}
                            {filteredProviders.length > 0 ? (
                                <div className="public-providers-grid">

                                    {filteredProviders.map((provider) => (
                                        <article
                                            className="provider-public-card"
                                            key={provider._id}
                                        >
                                            <div className="provider-public-top">
                                                <div className="provider-public-icon">
                                                    <Store size={28} />
                                                </div>

                                                <span
                                                    className={`provider-availability ${
                                                        provider.isAvailable
                                                            ? "is-available"
                                                            : "is-unavailable"
                                                    }`}
                                                >
                                                    <span />

                                                    {provider.isAvailable
                                                        ? "Available"
                                                        : "Unavailable"}
                                                </span>
                                            </div>

                                            <h3>{provider.businessName}</h3>

                                            <p className="provider-public-description">
                                                {provider.description}
                                            </p>

                                            <div className="provider-public-rating">
                                                <Star
                                                    size={17}
                                                    fill={
                                                        provider.totalReviews > 0
                                                            ? "currentColor"
                                                            : "none"
                                                    }
                                                />

                                                <strong>
                                                    {Number(
                                                        provider.averageRating || 0
                                                    ).toFixed(1)}
                                                </strong>

                                                <span>
                                                    ({provider.totalReviews || 0} reviews)
                                                </span>
                                            </div>

                                            <div className="provider-public-detail">
                                                <MapPin size={16} />

                                                <span>{provider.address}</span>
                                            </div>

                                            <div className="provider-public-tags">
                                                {provider.services?.slice(0, 3).map(
                                                    (service) => (
                                                        <span key={service}>
                                                            {serviceLabels[service] ||
                                                                formatLabel(service)}
                                                        </span>
                                                    )
                                                )}

                                                {provider.services?.length > 3 && (
                                                    <span>
                                                        +{provider.services.length - 3} more
                                                    </span>
                                                )}
                                            </div>

                                            <div className="provider-public-vehicles">
                                                <CarFront size={16} />

                                                <span>
                                                    {provider.vehicleTypes
                                                        ?.map(
                                                            (vehicle) =>
                                                                vehicleLabels[vehicle] ||
                                                                formatLabel(vehicle)
                                                        )
                                                        .join(", ")}
                                                </span>
                                            </div>

                                            <Link
                                                to="/book-assistance"
                                                className="provider-public-button"
                                            >
                                                Request Assistance
                                                <ArrowRight size={17} />
                                            </Link>
                                        </article>
                                    ))}

                                </div>
                            ) : (
                                <div className="providers-message providers-empty">
                                    <Search size={34} />

                                    <h3>No Matching Providers Found</h3>

                                    <p>
                                        We couldn't find providers matching your
                                        search criteria. Try changing your filters.
                                    </p>

                                    <button
                                        type="button"
                                        className="provider-filter-reset"
                                        onClick={clearProviderFilters}
                                    >
                                        Clear All Filters
                                    </button>
                                </div>
                            )}

                            <div className="providers-bottom-note">
                                <ShieldCheck size={18} />

                                <span>
                                    All providers displayed have been approved
                                    and verified by our administration team.
                                </span>
                            </div>
                        </>
                    )}

                </div>
            </section>

            {/* How It Works Section */}
            <section
                className="home-section how-section"
                id="how-it-works"
            >
                <div className="how-decoration how-decoration-one" />
                <div className="how-decoration how-decoration-two" />

                <div className="home-container">

                    <div className="section-heading">
                        <span className="section-eyebrow">
                            SIMPLE PROCESS
                        </span>

                        <h2>
                            Get Assistance in
                            <span> Four Simple Steps</span>
                        </h2>

                        <p>
                            We make it easier to find help when your vehicle
                            unexpectedly breaks down.
                        </p>
                    </div>

                    <div className="steps-grid">
                        {steps.map((step, index) => {
                            const Icon = step.icon;

                            return (
                                <div
                                    className="step-card"
                                    key={step.number}
                                >
                                    <div className="step-card-top">
                                        <span className="step-number">
                                            {step.number}
                                        </span>

                                        <span className="step-progress">
                                            STEP {index + 1}
                                        </span>
                                    </div>

                                    <div className="step-icon">
                                        <Icon size={27} />
                                    </div>

                                    <h3>{step.title}</h3>

                                    <p>{step.description}</p>

                                    {index !== steps.length - 1 && (
                                        <ArrowRight
                                            className="step-arrow"
                                            size={21}
                                        />
                                    )}
                                </div>
                            );
                        })}
                    </div>

                    <div className="how-bottom-note">
                        <Zap size={18} />

                        <span>
                            Quick, simple and convenient roadside assistance.
                        </span>
                    </div>

                </div>
            </section>

            {/* Why VehicleAssist Section */}
            <section className="home-section why-section" id="about">
                <div className="home-container why-container">

                    <div className="why-visual">
                        <div className="why-visual-main">
                            <div className="why-visual-pattern" />

                            <div className="why-visual-icon">
                                <CarFront
                                    size={115}
                                    strokeWidth={1.1}
                                />
                            </div>

                            <div className="why-visual-caption">
                                <ShieldCheck size={21} />

                                <span>Your journey matters to us.</span>
                            </div>

                            <div className="why-visual-label">
                                <span>VEHICLE</span>
                                <strong>ASSISTANCE</strong>
                            </div>
                        </div>

                        <div className="why-floating-card">
                            <Navigation size={20} />

                            <div>
                                <strong>Location Based</strong>
                                <span>Nearby service discovery</span>
                            </div>

                            <CircleCheck size={18} />
                        </div>

                        <div className="why-small-badge">
                            <ShieldCheck size={17} />
                            Trusted Support
                        </div>
                    </div>

                    <div className="why-content">
                        <span className="section-eyebrow">
                            WHY VEHICLEASSIST
                        </span>

                        <h2>
                            Roadside Support
                            <span> Made Easier</span>
                        </h2>

                        <p>
                            Finding reliable help during a vehicle breakdown should
                            not be complicated. Our platform connects customers with
                            suitable nearby service providers through a simple
                            location-based assistance system.
                        </p>

                        <div className="why-benefits">
                            {benefits.map((benefit) => (
                                <div key={benefit}>
                                    <CheckCircle2 size={19} />
                                    <span>{benefit}</span>
                                </div>
                            ))}
                        </div>

                        <Link
                            to="/book-assistance"
                            className="why-button"
                        >
                            Find Assistance
                            <ArrowRight size={18} />
                        </Link>
                    </div>

                </div>
            </section>

            {/* Provider CTA Section */}
            <section
                className="provider-cta-section"
                id="provider-benefits"
            >
                <div className="home-container">
                    <div className="provider-cta">

                        <div className="provider-cta-pattern" />

                        <div className="provider-cta-content">
                            <span>GROW YOUR SERVICE BUSINESS</span>

                            <h2>
                                Are You a Vehicle
                                <br />
                                Service Provider?
                            </h2>

                            <p>
                                Join our platform, connect with customers nearby
                                and grow your roadside assistance business.
                            </p>

                            <Link
                                to="/register"
                                className="provider-cta-button"
                            >
                                Become a Provider
                                <ArrowRight size={18} />
                            </Link>

                            <div className="provider-login-note">
                                Already registered?
                                <Link to="/login"> Provider Login</Link>
                            </div>
                        </div>

                        <div className="provider-cta-visual">
                            <div className="provider-cta-circle">
                                <Wrench
                                    size={88}
                                    strokeWidth={1.2}
                                />
                            </div>

                            <div className="provider-cta-small-circle">
                                <ShieldCheck size={29} />
                            </div>

                            <div className="provider-cta-mini-card">
                                <CircleCheck size={17} />
                                Trusted Network
                            </div>
                        </div>

                    </div>
                </div>
            </section>

        </div>
    );
}

export default Home;

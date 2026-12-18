
import { Link } from "react-router-dom";
import {
    ArrowRight,
    MapPin,
    ShieldCheck,
    Clock3,
    Star,
    Truck,
    BatteryCharging,
    Wrench,
    Fuel,
    CircleCheck,
    Navigation,
    Headset,
    Search,
    CarFront,
    ChevronRight,
    Zap,
    CheckCircle2,
    Sparkles,
    BadgeCheck,
    UserRound,
    UserPlus,
    LogIn,
    ArrowUpRight
} from "lucide-react";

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

function Home() {
    return (
        <div className="home-page">

            {/* Hero Section */}
            <section className="home-hero">
                <div className="hero-orb hero-orb-one" />
                <div className="hero-orb hero-orb-two" />
                <div className="hero-grid-pattern" />

                <div className="home-container hero-container">
                    <div className="hero-content">

                        <div className="hero-badge">
                            <span className="hero-badge-dot" />
                            YOUR JOURNEY, OUR PRIORITY
                            <Sparkles size={14} />
                        </div>

                        <h1>
                            Stranded on the Road?
                            <span> Help Is Closer Than You Think.</span>
                        </h1>

                        <p className="hero-description">
                            Vehicle trouble can happen anytime. Connect with trusted
                            nearby service providers and get reliable roadside
                            assistance wherever your journey takes you.
                        </p>

                        <div className="hero-actions">
                            <Link to="/book-assistance" className="hero-primary-button">
                                Find Assistance
                                <ArrowRight size={19} />
                            </Link>

                            <a href="#how-it-works" className="hero-secondary-button">
                                <span className="hero-play-icon">
                                    <ArrowRight size={15} />
                                </span>
                                How It Works
                            </a>
                        </div>

                        <div className="hero-trust-items">
                            <div>
                                <ShieldCheck size={18} />
                                <span>Trusted Providers</span>
                            </div>

                            <div>
                                <Clock3 size={18} />
                                <span>Quick Assistance</span>
                            </div>

                            <div>
                                <MapPin size={18} />
                                <span>Location Based</span>
                            </div>
                        </div>

                        <div className="hero-bottom-note">
                            <div className="hero-note-avatars">
                                <span><CarFront size={15} /></span>
                                <span><Wrench size={14} /></span>
                                <span><ShieldCheck size={14} /></span>
                            </div>

                            <p>
                                <strong>Assistance made simple.</strong>
                                <span>Find the right help for your vehicle.</span>
                            </p>
                        </div>
                    </div>

                    <div className="hero-visual">
                        <div className="hero-visual-glow" />

                        <div className="hero-image-card">
                            <div className="hero-image-placeholder">

                                <div className="hero-visual-top">
                                    <span className="hero-visual-label">
                                        <span className="hero-live-dot" />
                                        ROADside SUPPORT
                                    </span>

                                    <span className="hero-visual-status">
                                        <ShieldCheck size={15} />
                                        Reliable
                                    </span>
                                </div>

                                <div className="hero-map-decoration">
                                    <div className="map-route map-route-one" />
                                    <div className="map-route map-route-two" />
                                    <div className="map-dot map-dot-one" />
                                    <div className="map-dot map-dot-two" />
                                    <div className="map-dot map-dot-three" />
                                </div>

                                <div className="hero-car-circle">
                                    <div className="hero-car-inner">
                                        <CarFront size={118} strokeWidth={1.2} />
                                    </div>
                                </div>

                                <div className="hero-road-line" />

                                <div className="hero-location-pin">
                                    <MapPin size={22} />
                                </div>

                                <div className="hero-assistance-label">
                                    <span className="hero-live-dot" />
                                    Assistance is nearby
                                </div>

                                <div className="hero-visual-bottom">
                                    <span>VEHICLEASSIST</span>
                                    <span>HERE WHEN YOU NEED US</span>
                                </div>
                            </div>

                            <div className="hero-floating-card">
                                <div className="hero-floating-icon">
                                    <BadgeCheck size={22} />
                                </div>

                                <div>
                                    <strong>Verified Providers</strong>
                                    <span>Trusted assistance</span>
                                </div>

                                <CircleCheck className="hero-floating-check" size={20} />
                            </div>

                            <div className="hero-rating-card">
                                <div className="hero-rating-icon">
                                    <Star size={19} fill="currentColor" />
                                </div>

                                <div>
                                    <strong>Quality Service</strong>
                                    <span>Customer reviewed</span>
                                </div>
                            </div>

                            <div className="hero-distance-card">
                                <div className="hero-distance-icon">
                                    <Navigation size={19} />
                                </div>

                                <div>
                                    <strong>Nearby Support</strong>
                                    <span>Location based search</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="hero-bottom-shape" />
            </section>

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

                                    <Link to="/book-assistance" className="service-link">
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

            {/* How It Works Section */}
            <section className="home-section how-section" id="how-it-works">
                <div className="how-decoration how-decoration-one" />
                <div className="how-decoration how-decoration-two" />

                <div className="home-container">

                    <div className="section-heading">
                        <span className="section-eyebrow">SIMPLE PROCESS</span>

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
                                <div className="step-card" key={step.number}>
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
                                <CarFront size={115} strokeWidth={1.1} />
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

                        <Link to="/book-assistance" className="why-button">
                            Find Assistance
                            <ArrowRight size={18} />
                        </Link>
                    </div>

                </div>
            </section>

            {/* Provider CTA Section */}
            <section className="provider-cta-section" id="provider-benefits">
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

                            <Link to="/register" className="provider-cta-button">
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
                                <Wrench size={88} strokeWidth={1.2} />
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

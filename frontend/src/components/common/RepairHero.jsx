
import { Link } from "react-router-dom";
import {
    ArrowRight,
    ShieldCheck,
    Clock3,
    MapPin,
    Wrench,
    CheckCircle2
} from "lucide-react";
import "./RepairHero.css";

function RepairHero() {
    return (
        <section className="repair-hero">
            <div className="repair-hero-container">
                <div className="repair-hero-content">
                    <span className="repair-hero-badge">
                        <Wrench size={15} />
                        YOUR JOURNEY, OUR PRIORITY
                    </span>

                    <h1>
                        Vehicle Trouble?
                        <span> We're Here to Help.</span>
                    </h1>

                    <p>
                        Unexpected vehicle breakdown? Don't worry.
                        Find trusted professionals near you and get
                        back on the road with confidence.
                    </p>

                    <div className="repair-hero-actions">
                        <Link to="/book-assistance" className="repair-primary-btn">
                            Find Assistance <ArrowRight size={18} />
                        </Link>

                        <a href="#how-it-works" className="repair-secondary-btn">
                            How It Works
                        </a>
                    </div>

                    <div className="repair-hero-trust">
                        <div>
                            <ShieldCheck />
                            <span>Verified Mechanics</span>
                        </div>
                        <div>
                            <Clock3 />
                            <span>Quick Assistance</span>
                        </div>
                        <div>
                            <MapPin />
                            <span>Nearby Support</span>
                        </div>
                    </div>
                </div>

                <div className="repair-hero-visual">
                    <div className="repair-garage">
                        <div className="repair-garage-header">
                            <div>
                                <span className="repair-garage-dot"></span>
                                VEHICLE ASSIST GARAGE
                            </div>
                            <span className="repair-status">
                                REPAIR IN PROGRESS
                            </span>
                        </div>

                        <div className="repair-garage-lights">
                            <span></span>
                            <span></span>
                            <span></span>
                        </div>

                        <div className="repair-garage-scene">
                            <div className="repair-tool-board">
                                <Wrench />
                                <span></span>
                                <span></span>
                                <Wrench />
                            </div>

                            <div className="repair-mechanic">
                                <div className="repair-mechanic-head">
                                    <div className="repair-mechanic-hair"></div>
                                    <div className="repair-mechanic-face"></div>
                                </div>
                                <div className="repair-mechanic-body">
                                    <div className="repair-mechanic-shirt">
                                        <span>VA</span>
                                    </div>
                                </div>
                                <div className="repair-mechanic-arm"></div>
                            </div>

                            <div className="repair-car">
                                <div className="repair-car-body">
                                    <div className="repair-car-window"></div>
                                    <div className="repair-car-window repair-car-window-back"></div>
                                    <div className="repair-car-hood"></div>
                                    <div className="repair-car-light"></div>
                                    <div className="repair-car-grill"></div>
                                </div>

                                <div className="repair-car-wheel repair-wheel-left">
                                    <div></div>
                                </div>
                                <div className="repair-car-wheel repair-wheel-right">
                                    <div></div>
                                </div>
                            </div>

                            <div className="repair-toolbox">
                                <div></div>
                                <span></span>
                                <span></span>
                            </div>

                            <div className="repair-floor"></div>

                            <div className="repair-spark repair-spark-one"></div>
                            <div className="repair-spark repair-spark-two"></div>
                            <div className="repair-spark repair-spark-three"></div>
                        </div>

                        <div className="repair-garage-footer">
                            <span>
                                <CheckCircle2 size={16} />
                                PROFESSIONAL VEHICLE CARE
                            </span>
                            <span>EST. 2026</span>
                        </div>
                    </div>

                    <div className="repair-floating-card">
                        <div className="repair-floating-icon">
                            <ShieldCheck />
                        </div>
                        <div>
                            <strong>Trusted Providers</strong>
                            <span>Always ready to help</span>
                        </div>
                        <CheckCircle2 className="repair-floating-check" />
                    </div>
                </div>
            </div>
        </section>
    );
}

export default RepairHero;

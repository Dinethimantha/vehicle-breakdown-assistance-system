
import { useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Menu, Phone, LogIn, UserRound } from "lucide-react";
import Logo from "../common/Logo";
import "./Header.css";

function Header({ onMenuClick }) {
    const location = useLocation();
    const navigate = useNavigate();

    const scrollToSection = (section) => {
        if (section === "home") {
            if (location.pathname !== "/" || location.hash) {
                navigate("/");
            } else {
                window.scrollTo({
                    top: 0,
                    behavior: "smooth"
                });
            }
            return;
        }

        if (location.pathname !== "/" || location.hash !== `#${section}`) {
            navigate(`/#${section}`);
        } else {
            const element = document.getElementById(section);

            if (element) {
                const top =
                    element.getBoundingClientRect().top +
                    window.scrollY -
                    100;

                window.scrollTo({
                    top,
                    behavior: "smooth"
                });
            }
        }
    };

    useEffect(() => {
        if (location.pathname !== "/") return;

        const section = location.hash.replace("#", "");

        const timer = setTimeout(() => {
            if (!section) {
                window.scrollTo({
                    top: 0,
                    behavior: "smooth"
                });
                return;
            }

            const element = document.getElementById(section);

            if (element) {
                const top =
                    element.getBoundingClientRect().top +
                    window.scrollY -
                    100;

                window.scrollTo({
                    top,
                    behavior: "smooth"
                });
            }
        }, 150);

        return () => clearTimeout(timer);
    }, [location.pathname, location.hash]);

    const isActive = (section) => {
        if (location.pathname !== "/") return false;

        if (section === "home") {
            return !location.hash;
        }

        return location.hash === `#${section}`;
    };

    return (
        <header className="public-header va-public-header">
            <div className="public-header-inner va-public-header-inner">
                <Link
                    to="/"
                    className="header-brand va-header-brand"
                    onClick={(e) => {
                        e.preventDefault();
                        scrollToSection("home");
                    }}
                >
                    <Logo />
                </Link>

                <nav className="header-navigation va-header-navigation">
                    <a
                        href="/"
                        className={isActive("home") ? "active" : ""}
                        onClick={(e) => {
                            e.preventDefault();
                            scrollToSection("home");
                        }}
                    >
                        Home
                    </a>

                    <a
                        href="/#services"
                        className={isActive("services") ? "active" : ""}
                        onClick={(e) => {
                            e.preventDefault();
                            scrollToSection("services");
                        }}
                    >
                        Services
                    </a>

                    <a
                        href="/#how-it-works"
                        className={isActive("how-it-works") ? "active" : ""}
                        onClick={(e) => {
                            e.preventDefault();
                            scrollToSection("how-it-works");
                        }}
                    >
                        How It Works
                    </a>

                    <a
                        href="/#about"
                        className={isActive("about") ? "active" : ""}
                        onClick={(e) => {
                            e.preventDefault();
                            scrollToSection("about");
                        }}
                    >
                        About Us
                    </a>
                </nav>

                <div className="header-actions va-header-actions">
                    <a href="tel:1919" className="header-contact va-header-contact">
                        <Phone size={17} />
                        <span>Emergency Support</span>
                    </a>

                    <Link to="/customer/login" className="header-login va-header-login">
                        <UserRound size={17} />
                        <span>Customer Login</span>
                    </Link>

                    <Link to="/login" className="header-login va-provider-login">
                        <LogIn size={17} />
                        <span>Provider Login</span>
                    </Link>
                </div>

                <button
                    type="button"
                    className="mobile-menu-button va-mobile-menu-button"
                    onClick={onMenuClick}
                    aria-label="Open menu"
                >
                    <Menu size={23} />
                </button>
            </div>
        </header>
    );
}

export default Header;


import { Link, NavLink } from "react-router-dom";
import { Menu, Phone, LogIn, UserRound } from "lucide-react";
import Logo from "../common/Logo";

function Header({ onMenuClick }) {
  return (
    <header className="public-header">
      <div className="public-header-inner">
        <Link to="/" className="header-brand">
          <Logo />
        </Link>

        <nav className="header-navigation">
          <NavLink to="/" end>
            Home
          </NavLink>

          <a href="/#services">Services</a>
          <a href="/#how-it-works">How It Works</a>
          <a href="/#about">About Us</a>
        </nav>

        <div className="header-actions">
          <a href="tel:1919" className="header-contact">
            <Phone size={17} />
            <span>Emergency Support</span>
          </a>

          <Link to="/customer/login" className="header-login">
            <UserRound size={17} />
            <span>Customer Login</span>
          </Link>

          <Link to="/login" className="header-login">
            <LogIn size={17} />
            <span>Provider Login</span>
          </Link>
        </div>

        <button
          type="button"
          className="mobile-menu-button"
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

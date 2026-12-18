
import { Link } from "react-router-dom";
import {
  Globe,
  Camera,
  BriefcaseBusiness,
  Mail,
  MapPin,
  Phone,
  ArrowUpRight
} from "lucide-react";

import Logo from "../common/Logo";

function Footer() {
  return (
    <footer className="public-footer">
      <div className="footer-main">
        <div className="footer-brand-section">
          <Link to="/" className="footer-logo">
            <Logo light />
          </Link>

          <p>
            Reliable roadside assistance whenever and wherever you need it.
            Get connected with trusted vehicle service providers across Sri Lanka.
          </p>

          <div className="footer-socials">
            <a href="#social" aria-label="Website">
              <Globe size={18} />
            </a>

            <a href="#social" aria-label="Photography">
              <Camera size={18} />
            </a>

            <a href="#social" aria-label="Professional Network">
              <BriefcaseBusiness size={18} />
            </a>
          </div>
        </div>

        <div className="footer-links-section">
          <h3>Quick Links</h3>
          <Link to="/">Home</Link>
          <a href="/#services">Our Services</a>
          <a href="/#how-it-works">How It Works</a>
          <a href="/#about">About Us</a>
        </div>

        <div className="footer-links-section">
          <h3>For Providers</h3>
          <Link to="/register">Become a Provider</Link>
          <Link to="/login">Provider Login</Link>
          <a href="/#provider-benefits">Provider Benefits</a>
        </div>

        <div className="footer-contact-section">
          <h3>Contact Us</h3>

          <div>
            <MapPin size={18} />
            <span>Sri Lanka</span>
          </div>

          <div>
            <Phone size={18} />
            <span>Contact details coming soon</span>
          </div>

          <div>
            <Mail size={18} />
            <span>Support details coming soon</span>
          </div>
        </div>
      </div>

      <div className="footer-bottom">
        <p>
          © {new Date().getFullYear()} VehicleAssist. All rights reserved.
        </p>

        <div>
          <a href="/#privacy">Privacy Policy</a>
          <a href="/#terms">Terms & Conditions</a>
        </div>

        <a href="#root" className="footer-back-top">
          Back to top <ArrowUpRight size={15} />
        </a>
      </div>
    </footer>
  );
}

export default Footer;

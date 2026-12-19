
import "./Logo.css";

function Logo({ collapsed = false, light = false }) {
    return (
        <div
            className={`vehicle-assist-logo ${
                light ? "vehicle-assist-logo-light" : ""
            } ${collapsed ? "vehicle-assist-logo-collapsed" : ""}`}
        >
            <img
                src="/images/vehicle-assist-logo.png"
                alt="Vehicle Assist Logo"
                className="vehicle-assist-logo-image"
            />

            {!collapsed && (
                <div className="vehicle-assist-logo-text">
                    <div className="vehicle-assist-logo-name">
                        VEHICLE <span>ASSIST</span>
                    </div>

                    <div className="vehicle-assist-logo-tagline">
                        24/7 BREAKDOWN SUPPORT
                    </div>
                </div>
            )}
        </div>
    );
}

export default Logo;

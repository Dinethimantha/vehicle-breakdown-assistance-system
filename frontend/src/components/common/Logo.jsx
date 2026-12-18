
import { CarFront, ShieldCheck } from "lucide-react";

function Logo({ collapsed = false, light = false }) {
  return (
    <div className={`app-logo ${light ? "app-logo-light" : ""}`}>
      <div className="app-logo-icon">
        <CarFront size={25} strokeWidth={2.2} />
        <span className="app-logo-shield">
          <ShieldCheck size={12} strokeWidth={2.5} />
        </span>
      </div>

      {!collapsed && (
        <div className="app-logo-text">
          <span className="app-logo-name">
            Vehicle<span>Assist</span>
          </span>
          <span className="app-logo-tagline">
            ROADside SUPPORT
          </span>
        </div>
      )}
    </div>
  );
}

export default Logo;

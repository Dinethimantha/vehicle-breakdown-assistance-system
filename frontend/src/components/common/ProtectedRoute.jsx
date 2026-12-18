
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

function ProtectedRoute({ allowedRoles = [] }) {
    const { user, token, isAuthenticated } = useAuth();
    const location = useLocation();

    if (!isAuthenticated || !token || !user) {
        return <Navigate to="/login" state={{ from: location }} replace />;
    }

    if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
        if (user.role === "admin") {
            return <Navigate to="/admin/dashboard" replace />;
        }

        if (user.role === "provider") {
            return <Navigate to="/provider/dashboard" replace />;
        }

        return <Navigate to="/" replace />;
    }

    return <Outlet />;
}

export default ProtectedRoute;

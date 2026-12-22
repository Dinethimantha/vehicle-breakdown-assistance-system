
import { useEffect, useState } from "react";
import {
    BrowserRouter,
    Routes,
    Route,
    Link,
    Outlet,
    useNavigate
} from "react-router-dom";
import { LockKeyhole, ShieldAlert, LogOut } from "lucide-react";

import { useAuth } from "./context/AuthContext";

import MainLayout from "./components/layout/MainLayout";
import ProtectedRoute from "./components/common/ProtectedRoute";
import LoadingScreen from "./components/common/LoadingScreen";

import Home from "./pages/Home";
import Login from "./pages/auth/Login";
import Register from "./pages/auth/Register";

import AdminDashboard from "./pages/admin/AdminDashboard";
import PendingProviders from "./pages/admin/PendingProviders";
import AllProviders from "./pages/admin/AllProviders";
import AllCustomers from "./pages/admin/AllCustomers";
import AdminBookings from "./pages/admin/AdminBookings";
import AdminReviews from "./pages/admin/AdminReviews";
import AdminCommissions from "./pages/admin/AdminCommissions";
import AdminNotifications from "./pages/admin/AdminNotifications";
import AdminSettings from "./pages/admin/AdminSettings";
import AdminChats from "./pages/admin/AdminChats";

import ProviderDashboard from "./pages/provider/ProviderDashboard";
import ProviderRequests from "./pages/provider/ProviderRequests";
import ProviderServices from "./pages/provider/ProviderServices";
import ProviderProfile from "./pages/provider/ProviderProfile";
import ProviderNotifications from "./pages/provider/ProviderNotifications";
import ProviderSettings from "./pages/provider/ProviderSettings";
import ProviderVerification from "./pages/provider/ProviderVerification";
import ProviderCommissions from "./pages/provider/ProviderCommissions";
import ProviderReviews from "./pages/provider/ProviderReviews";
import ProviderLiveTracking from "./pages/provider/ProviderLiveTracking";
import ProviderChat from "./pages/provider/ProviderChat";

import CustomerDashboard from "./pages/customer/CustomerDashboard";
import CustomerBookings from "./pages/customer/CustomerBookings";
import CustomerNotifications from "./pages/customer/CustomerNotifications";
import CustomerProfile from "./pages/customer/CustomerProfile";
import CustomerSettings from "./pages/customer/CustomerSettings";
import CustomerLiveTracking from "./pages/customer/CustomerLiveTracking";
import GuestBooking from "./pages/customer/GuestBooking";
import CustomerChat from "./pages/customer/CustomerChat";

function ComingSoon() {
    return (
        <div className="coming-soon-page">
            <h1>Coming Soon</h1>
            <p>This page is currently under development.</p>
            <Link to="/">Back to Home</Link>
        </div>
    );
}

function NotFound() {
    return (
        <div className="coming-soon-page">
            <h1>404</h1>
            <p>The page you are looking for could not be found.</p>
            <Link to="/">Back to Home</Link>
        </div>
    );
}

function ProviderAccountLocked() {
    const { accountLock, logout } = useAuth();
    const navigate = useNavigate();

    const handleLogout = () => {
        logout();
        navigate("/login", { replace: true });
    };

    return (
        <div
            style={{
                minHeight: "100vh",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                padding: "25px",
                background: "linear-gradient(135deg, #ecfdf5, #fff7ed)"
            }}
        >
            <div
                style={{
                    width: "100%",
                    maxWidth: "520px",
                    padding: "40px 30px",
                    background: "#ffffff",
                    borderRadius: "24px",
                    boxShadow: "0 15px 50px rgba(15, 23, 42, 0.10)",
                    textAlign: "center"
                }}
            >
                <div
                    style={{
                        width: "85px",
                        height: "85px",
                        margin: "0 auto 22px",
                        borderRadius: "24px",
                        background: "#fff1e6",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        color: "#ea580c"
                    }}
                >
                    <LockKeyhole size={42} />
                </div>

                <div
                    style={{
                        color: "#ea580c",
                        fontSize: "13px",
                        fontWeight: "800",
                        letterSpacing: "1.5px",
                        marginBottom: "10px"
                    }}
                >
                    ACCOUNT RESTRICTED
                </div>

                <h1
                    style={{
                        color: "#142b46",
                        fontSize: "28px",
                        fontWeight: "800",
                        marginBottom: "14px"
                    }}
                >
                    Your Provider Account is Locked
                </h1>

                <p
                    style={{
                        color: "#64748b",
                        lineHeight: "1.7",
                        marginBottom: "24px"
                    }}
                >
                    Your provider account access has been temporarily
                    restricted. Please review the reason below and contact
                    the administrator if you need assistance.
                </p>

                <div
                    style={{
                        background: "#fff7ed",
                        border: "1px solid #fed7aa",
                        borderRadius: "14px",
                        padding: "18px",
                        textAlign: "left",
                        marginBottom: "20px"
                    }}
                >
                    <div
                        style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "9px",
                            color: "#c2410c",
                            fontWeight: "700",
                            marginBottom: "10px"
                        }}
                    >
                        <ShieldAlert size={19} />
                        Lock Information
                    </div>

                    <div
                        style={{
                            color: "#9a3412",
                            fontSize: "13px",
                            fontWeight: "700",
                            marginBottom: "8px"
                        }}
                    >
                        Lock Type:{" "}
                        {accountLock?.lockType === "manual"
                            ? "Manual Lock by Administrator"
                            : "Automatic Commission Lock"}
                    </div>

                    <p
                        style={{
                            color: "#7c2d12",
                            fontSize: "14px",
                            lineHeight: "1.7",
                            margin: 0
                        }}
                    >
                        {accountLock?.message ||
                            "Your account has been locked. Please contact the administrator."}
                    </p>
                </div>

                <div
                    style={{
                        background: "#f0fdfa",
                        border: "1px solid #99f6e4",
                        borderRadius: "12px",
                        padding: "15px",
                        marginBottom: "25px",
                        color: "#115e59",
                        fontSize: "13px",
                        lineHeight: "1.7"
                    }}
                >
                    Please settle any outstanding commission payments if
                    applicable. Your account access will be restored
                    according to the administrator's account settings.
                </div>

                <button
                    type="button"
                    onClick={handleLogout}
                    style={{
                        width: "100%",
                        border: "none",
                        borderRadius: "12px",
                        padding: "14px",
                        background: "linear-gradient(135deg, #ea580c, #f97316)",
                        color: "#ffffff",
                        fontWeight: "700",
                        fontSize: "15px",
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: "9px"
                    }}
                >
                    <LogOut size={18} />
                    Logout
                </button>
            </div>
        </div>
    );
}

function ProviderAccountGuard() {
    const { isAccountLocked } = useAuth();

    if (isAccountLocked) {
        return <ProviderAccountLocked />;
    }

    return <Outlet />;
}

function App() {
    const [showLoading, setShowLoading] = useState(
        () => sessionStorage.getItem("vehicleAssistIntroSeen") !== "true"
    );

    useEffect(() => {
        if (!showLoading) return;

        sessionStorage.setItem("vehicleAssistIntroSeen", "true");

        const timer = setTimeout(() => {
            setShowLoading(false);
        }, 4000);

        return () => clearTimeout(timer);
    }, [showLoading]);

    return (
        <BrowserRouter>
            {showLoading && <LoadingScreen />}

            <Routes>
                <Route element={<MainLayout />}>
                    <Route path="/" element={<Home />} />

                    <Route path="/login" element={<Login />} />
                    <Route path="/register" element={<Register />} />

                    <Route path="/customer/login" element={<Login />} />
                    <Route path="/customer/register" element={<Register />} />

                    <Route
                        path="/book-assistance"
                        element={<GuestBooking />}
                    />
                </Route>

                <Route element={<ProtectedRoute allowedRoles={["admin"]} />}>
                    <Route element={<MainLayout role="admin" />}>
                        <Route path="/admin/dashboard" element={<AdminDashboard />} />
                        <Route path="/admin/providers/pending" element={<PendingProviders />} />
                        <Route path="/admin/providers" element={<AllProviders />} />
                        <Route path="/admin/customers" element={<AllCustomers />} />
                        <Route path="/admin/bookings" element={<AdminBookings />} />
                        <Route path="/admin/reviews" element={<AdminReviews />} />
                        <Route path="/admin/commissions" element={<AdminCommissions />} />
                        <Route path="/admin/notifications" element={<AdminNotifications />} />
                        <Route path="/admin/settings" element={<AdminSettings />} />
                        <Route path="/admin/chats" element={<AdminChats />} />
                    </Route>
                </Route>

                <Route element={<ProtectedRoute allowedRoles={["provider"]} />}>
                    <Route element={<ProviderAccountGuard />}>
                        <Route element={<MainLayout role="provider" />}>
                            <Route path="/provider/dashboard" element={<ProviderDashboard />} />
                            <Route path="/provider/verification" element={<ProviderVerification />} />
                            <Route path="/provider/requests" element={<ProviderRequests />} />
                            <Route path="/provider/services" element={<ProviderServices />} />
                            <Route path="/provider/profile" element={<ProviderProfile />} />
                            <Route path="/provider/reviews" element={<ProviderReviews />} />
                            <Route path="/provider/commissions" element={<ProviderCommissions />} />
                            <Route path="/provider/notifications" element={<ProviderNotifications />} />
                            <Route path="/provider/settings" element={<ProviderSettings />} />
                            <Route path="/provider/tracking" element={<ProviderLiveTracking />} />
                            <Route path="/provider/chat" element={<ProviderChat />} />
                        </Route>
                    </Route>
                </Route>

                <Route element={<ProtectedRoute allowedRoles={["customer"]} />}>
                    <Route element={<MainLayout role="customer" />}>
                        <Route path="/customer/dashboard" element={<CustomerDashboard />} />

                        <Route
                            path="/customer/quick-assistance"
                            element={<GuestBooking />}
                        />

                        <Route path="/customer/bookings" element={<CustomerBookings />} />
                        <Route path="/customer/notifications" element={<CustomerNotifications />} />
                        <Route path="/customer/profile" element={<CustomerProfile />} />
                        <Route path="/customer/settings" element={<CustomerSettings />} />
                        <Route path="/customer/tracking/:bookingId" element={<CustomerLiveTracking />} />
                        <Route path="/customer/chat" element={<CustomerChat />} />
                    </Route>
                </Route>

                <Route path="*" element={<NotFound />} />
            </Routes>
        </BrowserRouter>
    );
}

export default App;

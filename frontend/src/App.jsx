
import { BrowserRouter, Routes, Route, Link } from "react-router-dom";

import MainLayout from "./components/layout/MainLayout";
import ProtectedRoute from "./components/common/ProtectedRoute";

import Home from "./pages/Home";
import Login from "./pages/auth/Login";
import Register from "./pages/auth/Register";

import AdminDashboard from "./pages/admin/AdminDashboard";
import PendingProviders from "./pages/admin/PendingProviders";
import AllProviders from "./pages/admin/AllProviders";
import AdminBookings from "./pages/admin/AdminBookings";
import AdminCommissions from "./pages/admin/AdminCommissions";
import AdminNotifications from "./pages/admin/AdminNotifications";
import AdminSettings from "./pages/admin/AdminSettings";

import ProviderDashboard from "./pages/provider/ProviderDashboard";
import ProviderRequests from "./pages/provider/ProviderRequests";
import ProviderServices from "./pages/provider/ProviderServices";
import ProviderProfile from "./pages/provider/ProviderProfile";
import ProviderNotifications from "./pages/provider/ProviderNotifications";
import ProviderSettings from "./pages/provider/ProviderSettings";

import CustomerDashboard from "./pages/customer/CustomerDashboard";
import CustomerBookings from "./pages/customer/CustomerBookings";
import CustomerNotifications from "./pages/customer/CustomerNotifications";
import CustomerProfile from "./pages/customer/CustomerProfile";
import CustomerSettings from "./pages/customer/CustomerSettings";
import GuestBooking from "./pages/customer/GuestBooking";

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

function App() {
    return (
        <BrowserRouter>
            <Routes>

                <Route element={<MainLayout />}>
                    <Route path="/" element={<Home />} />

                    <Route path="/login" element={<Login />} />
                    <Route path="/register" element={<Register />} />

                    <Route
                        path="/customer/login"
                        element={<Login />}
                    />

                    <Route
                        path="/customer/register"
                        element={<Register />}
                    />

                    <Route
                        path="/book-assistance"
                        element={<GuestBooking />}
                    />
                </Route>

                <Route element={<ProtectedRoute allowedRoles={["admin"]} />}>
                    <Route element={<MainLayout role="admin" />}>

                        <Route
                            path="/admin/dashboard"
                            element={<AdminDashboard />}
                        />

                        <Route
                            path="/admin/providers/pending"
                            element={<PendingProviders />}
                        />

                        <Route
                            path="/admin/providers"
                            element={<AllProviders />}
                        />

                        <Route
                            path="/admin/bookings"
                            element={<AdminBookings />}
                        />

                        <Route
                            path="/admin/commissions"
                            element={<AdminCommissions />}
                        />

                        <Route
                            path="/admin/notifications"
                            element={<AdminNotifications />}
                        />

                        <Route
                            path="/admin/settings"
                            element={<AdminSettings />}
                        />

                    </Route>
                </Route>

                <Route element={<ProtectedRoute allowedRoles={["provider"]} />}>
                    <Route element={<MainLayout role="provider" />}>

                        <Route
                            path="/provider/dashboard"
                            element={<ProviderDashboard />}
                        />

                        <Route
                            path="/provider/requests"
                            element={<ProviderRequests />}
                        />

                        <Route
                            path="/provider/services"
                            element={<ProviderServices />}
                        />

                        <Route
                            path="/provider/profile"
                            element={<ProviderProfile />}
                        />

                        <Route
                            path="/provider/notifications"
                            element={<ProviderNotifications />}
                        />

                        <Route
                            path="/provider/settings"
                            element={<ProviderSettings />}
                        />

                    </Route>
                </Route>

                <Route element={<ProtectedRoute allowedRoles={["customer"]} />}>
                    <Route element={<MainLayout role="customer" />}>

                        <Route
                            path="/customer/dashboard"
                            element={<CustomerDashboard />}
                        />

                        <Route
                            path="/customer/bookings"
                            element={<CustomerBookings />}
                        />

                        <Route
                            path="/customer/notifications"
                            element={<CustomerNotifications />}
                        />

                        <Route
                            path="/customer/profile"
                            element={<CustomerProfile />}
                        />

                        <Route
                            path="/customer/settings"
                            element={<CustomerSettings />}
                        />

                    </Route>
                </Route>

                <Route path="*" element={<NotFound />} />

            </Routes>
        </BrowserRouter>
    );
}

export default App;

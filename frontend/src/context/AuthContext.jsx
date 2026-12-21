
import { createContext, useContext, useEffect, useState } from "react";
import authService from "../services/authService";
import api from "../services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [user, setUser] = useState(() => {
        try {
            const savedUser = localStorage.getItem("vehicleAssistUser");
            return savedUser ? JSON.parse(savedUser) : null;
        } catch {
            localStorage.removeItem("vehicleAssistUser");
            return null;
        }
    });

    const [token, setToken] = useState(() =>
        localStorage.getItem("vehicleAssistToken")
    );

    const [loading, setLoading] = useState(false);
    const [accountLock, setAccountLock] = useState(null);

    useEffect(() => {
        if (token) {
            localStorage.setItem("vehicleAssistToken", token);
        } else {
            localStorage.removeItem("vehicleAssistToken");
        }
    }, [token]);

    const updateUser = (updatedUser) => {
        if (!updatedUser) return;

        setUser(updatedUser);

        localStorage.setItem(
            "vehicleAssistUser",
            JSON.stringify(updatedUser)
        );
    };

    const handleAccountLock = (error) => {
        const lockData = error.response?.data;

        if (error.response?.status === 403 && lockData?.accountLocked) {
            const lockInfo = {
                locked: true,
                lockType: lockData.lockType || "automatic",
                message:
                    lockData.message ||
                    "Your provider account is locked. Please contact the administrator."
            };

            setAccountLock(lockInfo);

            return lockInfo;
        }

        return null;
    };

    const refreshUser = async () => {
        try {
            const response = await api.get("/auth/me");

            const updatedUser =
                response.data.user ||
                response.data.data?.user;

            if (!updatedUser) {
                throw new Error("Unable to retrieve updated user details.");
            }

            updateUser(updatedUser);
            setAccountLock(null);

            return updatedUser;
        } catch (error) {
            const lockInfo = handleAccountLock(error);

            if (lockInfo) {
                throw error;
            }

            console.error(
                "Failed to refresh user details:",
                error.response?.data || error.message
            );

            throw error;
        }
    };

    const login = async (loginData) => {
        setLoading(true);
        setAccountLock(null);

        try {
            const response = await authService.loginUser(loginData);

            if (!response.token || !response.user) {
                throw new Error("Invalid login response from server.");
            }

            setToken(response.token);
            setUser(response.user);

            localStorage.setItem("vehicleAssistToken", response.token);
            localStorage.setItem(
                "vehicleAssistUser",
                JSON.stringify(response.user)
            );

            try {
                await refreshUser();
            } catch (error) {
                const lockInfo = handleAccountLock(error);

                if (lockInfo) {
                    return {
                        ...response,
                        accountLocked: true,
                        lockInfo
                    };
                }

                throw error;
            }

            return response;
        } finally {
            setLoading(false);
        }
    };

    const register = async (providerData) => {
        setLoading(true);

        try {
            return await authService.registerProvider(providerData);
        } finally {
            setLoading(false);
        }
    };

    const logout = () => {
        setToken(null);
        setUser(null);
        setAccountLock(null);

        localStorage.removeItem("vehicleAssistToken");
        localStorage.removeItem("vehicleAssistUser");
    };

    const value = {
        user,
        token,
        loading,
        accountLock,
        isAuthenticated: Boolean(token && user),
        isAccountLocked: Boolean(accountLock?.locked),
        login,
        register,
        logout,
        updateUser,
        refreshUser
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);

    if (!context) {
        throw new Error("useAuth must be used inside AuthProvider.");
    }

    return context;
}

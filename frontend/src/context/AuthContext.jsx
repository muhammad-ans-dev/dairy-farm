/**
 * AuthContext
 * Manages DUAL authentication state:
 *   1. Customer session (user, login, logout)
 *   2. Admin session (adminUser, adminLogin, adminLogout)
 * Both sessions are fully independent — stored securely under HttpOnly cookies.
 */
import { createContext, useState, useEffect } from 'react';
import { toast } from 'react-toastify';
import authService from '../services/authService';
import api from '../services/api';
import { getPathLanguage, localizePath } from '../i18n/translations';

const APP_TARGET = import.meta.env.VITE_APP_TARGET || 'storefront';
const IS_ADMIN_APP = APP_TARGET === 'admin';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
    // ─── Customer Session ───
    const [user, setUser] = useState(null);

    // ─── Admin Session ───
    const [adminUser, setAdminUser] = useState(null);

    const [loading, setLoading] = useState(true);

    // ─── Restore Sessions on Mount ───
    useEffect(() => {
        const restoreSessions = async () => {
            try {
                if (IS_ADMIN_APP) {
                    const data = await authService.getAdminMe();
                    if (data?.user) setAdminUser(data.user);
                } else {
                    const data = await authService.getMe();
                    if (data?.user) setUser(data.user);
                }
            } catch {
                // Ignore silent boot-up 401s
            } finally {
                setLoading(false);
            }
        };

        restoreSessions();
    }, []);

    // ─── Inactivity Inactivity Timeout ───
    useEffect(() => {
        if (!user && !adminUser) return undefined;

        const updateActivity = () => {
            sessionStorage.setItem('dairy_last_activity', Date.now().toString());
        };

        // Events to monitor for activity
        const events = ['mousemove', 'mousedown', 'keydown', 'scroll', 'touchstart'];
        events.forEach((event) => window.addEventListener(event, updateActivity));

        // Initialize activity timestamp if missing
        if (!sessionStorage.getItem('dairy_last_activity')) {
            updateActivity();
        }

        const timeoutMs = parseInt(import.meta.env.VITE_SESSION_TIMEOUT_MS) || 1800000; // default 30 mins

        const interval = setInterval(async () => {
            const lastActivity = parseInt(sessionStorage.getItem('dairy_last_activity')) || Date.now();
            if (Date.now() - lastActivity > timeoutMs) {
                // Inactive for too long!
                if (user) {
                    setUser(null);
                    toast.info('Session expired due to inactivity.');
                    try {
                        await authService.logout();
                    } catch {
                        // ignore clear issues
                    }
                    window.location.href = localizePath('/login', getPathLanguage(window.location.pathname));
                }
                if (adminUser) {
                    setAdminUser(null);
                    toast.info('Admin session expired due to inactivity.');
                    try {
                        await authService.adminLogout();
                    } catch {
                        // ignore clear issues
                    }
                    window.location.href = '/admin/login';
                }
            }
        }, 10000); // Check every 10 seconds

        return () => {
            events.forEach((event) => window.removeEventListener(event, updateActivity));
            clearInterval(interval);
        };
    }, [user, adminUser]);

    // ─── Customer Login ───
    const login = async (credentials) => {
        try {
            const data = await authService.login(credentials);
            setUser(data.user);
            toast.success(`Welcome back, ${data.user.name}!`);
            return data.user;
        } catch (error) {
            const msg = error.response?.data?.message || 'Login failed';
            toast.error(msg);
            throw error;
        }
    };

    // ─── Admin Login (separate endpoint + storage) ───
    const adminLogin = async (credentials) => {
        try {
            const data = await authService.adminLogin(credentials);
            setAdminUser(data.user);
            toast.success(`Welcome, ${data.user.name}! (${data.user.role})`);
            return data.user;
        } catch (error) {
            const msg = error.response?.data?.message || 'Admin login failed';
            toast.error(msg);
            throw error;
        }
    };

    // ─── Customer Signup ───
    const signup = async (userData) => {
        try {
            const data = await authService.signup(userData);
            setUser(data.user);
            toast.success('Account created successfully!');
            return data.user;
        } catch (error) {
            const msg = error.response?.data?.message || 'Signup failed';
            toast.error(msg);
            throw error;
        }
    };

    // ─── Google OAuth Login ───
    const googleLogin = async (credentialResponse) => {
        try {
            const { data } = await api.post('/auth/google', {
                credential: credentialResponse.credential,
            });
            setUser(data.user);
            toast.success(`Welcome back, ${data.user.name}!`);
            return data.user;
        } catch (error) {
            const msg = error.response?.data?.message || 'Google login failed';
            toast.error(msg);
            throw error;
        }
    };

    // ─── Customer Logout ───
    const logout = async () => {
        try {
            await authService.logout();
        } catch {
            // Ignore API failures during logout
        } finally {
            setUser(null);
            toast.info('Logged out successfully.');
        }
    };

    // ─── Admin Logout (does NOT touch customer session) ───
    const adminLogout = async () => {
        try {
            await authService.adminLogout();
        } catch {
            // Ignore API failures during logout
        } finally {
            setAdminUser(null);
            toast.info('Admin session ended.');
        }
    };

    const updateAuthUser = (updatedUser) => {
        setUser(updatedUser);
    };

    const value = {
        // Customer
        user,
        loading,
        login,
        signup,
        googleLogin,
        logout,
        updateAuthUser,
        isAuthenticated: !!user,
        // Admin
        adminUser,
        adminLogin,
        adminLogout,
        isAdminAuthenticated: !!adminUser,
    };

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export default AuthContext;

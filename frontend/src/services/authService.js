/**
 * Auth Service
 * Handles login, signup, forgot-password API calls
 */
import api from './api';

const authService = {
    login: async ({ email, password, role }) => {
        const { data } = await api.post('/auth/login', { email, password, role });
        return data;
    },

    signup: async ({ name, email, password, role }) => {
        const { data } = await api.post('/auth/signup', { name, email, password, role });
        return data;
    },

    forgotPassword: async (email) => {
        const { data } = await api.post('/auth/forgot-password', { email }, { skipErrorToast: true });
        return data;
    },

    verifyOtp: async ({ email, otp }) => {
        const { data } = await api.post('/auth/verify-otp', { email, otp }, { skipErrorToast: true });
        return data;
    },

    resetPassword: async ({ email, otp, password }) => {
        const { data } = await api.post('/auth/reset-password', { email, otp, password }, { skipErrorToast: true });
        return data;
    },

    adminLogin: async ({ email, password, role }) => {
        const { data } = await api.post('/auth/admin-login', { email, password, role });
        return data;
    },

    updateMyProfile: async ({ name, email }) => {
        const { data } = await api.put('/auth/update-profile', { name, email });
        return data;
    },

    changePassword: async ({ currentPassword, newPassword, confirmPassword }) => {
        const { data } = await api.put('/auth/change-password', { currentPassword, newPassword, confirmPassword }, { skipErrorToast: true });
        return data;
    },

    getMe: async () => {
        const { data } = await api.get('/auth/me', {
            skipErrorToast: true,
            skipAuthRedirect: true,
            headers: { 'X-Session-Scope': 'customer' }
        });
        return data;
    },

    getAdminMe: async () => {
        const { data } = await api.get('/auth/admin-me', {
            skipErrorToast: true,
            skipAuthRedirect: true,
            headers: { 'X-Session-Scope': 'admin' }
        });
        return data;
    },

    logout: async () => {
        const { data } = await api.post('/auth/logout');
        return data;
    },

    adminLogout: async () => {
        const { data } = await api.post('/auth/admin-logout');
        return data;
    },
};

export default authService;

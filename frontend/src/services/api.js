/**
 * Axios API Instance
 * Centralized API configuration for HttpOnly cookie sessions and error handling.
 * Supports dual-session scope headers for customer and admin requests.
 */
import axios from 'axios';
import { toast } from 'react-toastify';
import { getPathLanguage, localizePath } from '../i18n/translations';

const APP_TARGET = import.meta.env.VITE_APP_TARGET || 'storefront';

const LOCAL_HOST_PATTERN = /^(localhost|127(?:\.\d{1,3}){3}|0(?:\.\d{1,3}){3}|\[?::1\]?)$/i;

const trimTrailingSlashes = (value) => String(value || '').trim().replace(/\/+$/, '');

const deriveApiBaseUrl = () => {
    if (typeof window === 'undefined') {
        return '/api';
    }

    const { hostname, protocol } = window.location;
    if (!hostname || LOCAL_HOST_PATTERN.test(hostname)) {
        return '/api';
    }

    const domainParts = hostname.split('.').filter(Boolean);
    if (domainParts.length < 2) {
        return '/api';
    }

    const rootDomain = domainParts.slice(-2).join('.');
    return `${protocol}//shop.${rootDomain}/api`;
};

const normalizeApiBaseUrl = (value) => {
    const baseUrl = trimTrailingSlashes(value) || trimTrailingSlashes(deriveApiBaseUrl());
    return baseUrl || '/api';
};

const API_BASE_URL = normalizeApiBaseUrl(import.meta.env.VITE_API_BASE_URL);

const getApiUrl = (path) => `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`;

// Create axios instance pointing to backend
const api = axios.create({
    baseURL: API_BASE_URL,
    headers: {
        'Content-Type': 'application/json',
    },
    timeout: 30000,
    withCredentials: true,
});

const CSRF_COOKIE_NAME = 'dairy_csrf_token';
const CSRF_HEADER_NAME = 'X-CSRF-Token';
const UNSAFE_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

const getCurrentSessionScope = () => (APP_TARGET === 'admin' ? 'admin' : 'customer');

const getHeader = (headers, name) => {
    if (!headers) return undefined;
    if (typeof headers.get === 'function') return headers.get(name);
    return headers[name] || headers[name.toLowerCase()];
};

const setHeader = (headers, name, value) => {
    if (typeof headers.set === 'function') {
        headers.set(name, value);
        return;
    }
    headers[name] = value;
};

const getCookieValue = (name) => {
    const encodedName = `${encodeURIComponent(name)}=`;
    return document.cookie
        .split(';')
        .map((cookie) => cookie.trim())
        .find((cookie) => cookie.startsWith(encodedName))
        ?.slice(encodedName.length) || '';
};

let csrfTokenCache = '';
let csrfTokenRequest = null;

const fetchCsrfToken = async () => {
    if (!csrfTokenRequest) {
        csrfTokenRequest = axios
            .get(getApiUrl('/auth/csrf-token'), {
                withCredentials: true,
                headers: { 'X-Session-Scope': getCurrentSessionScope() },
            })
            .then((response) => {
                csrfTokenCache = response.data?.csrfToken || getCookieValue(CSRF_COOKIE_NAME);
                return csrfTokenCache;
            })
            .finally(() => {
                csrfTokenRequest = null;
            });
    }

    return csrfTokenRequest;
};

const ensureCsrfHeader = async (config) => {
    const method = String(config.method || 'get').toUpperCase();
    const url = String(config.url || '');

    if (!UNSAFE_METHODS.has(method) || url.includes('/auth/csrf-token')) {
        return;
    }

    let csrfToken = getCookieValue(CSRF_COOKIE_NAME) || csrfTokenCache;
    if (!csrfToken) {
        csrfToken = await fetchCsrfToken();
    }

    if (csrfToken) {
        setHeader(config.headers, CSRF_HEADER_NAME, csrfToken);
    }
};

// Request interceptor — attach X-Session-Scope header based on current route
api.interceptors.request.use(
    async (config) => {
        config.headers = config.headers || {};
        if (!getHeader(config.headers, 'X-Session-Scope')) {
            setHeader(config.headers, 'X-Session-Scope', getCurrentSessionScope());
        }
        await ensureCsrfHeader(config);
        return config;
    },
    (error) => Promise.reject(error)
);

// Response interceptor — global error handling
api.interceptors.response.use(
    (response) => response,
    async (error) => {
        const isCsrfError =
            error.response?.status === 403 && error.response?.data?.code === 'CSRF_TOKEN_INVALID';

        if (isCsrfError && error.config && !error.config._csrfRetry) {
            error.config._csrfRetry = true;
            const csrfToken = await fetchCsrfToken();

            if (csrfToken) {
                error.config.headers = error.config.headers || {};
                setHeader(error.config.headers, CSRF_HEADER_NAME, csrfToken);
                return api(error.config);
            }
        }

        if (error.config?.skipErrorToast) {
            return Promise.reject(error);
        }

        const message =
            error.response?.data?.message || error.message || 'Something went wrong';

        const isAdminRoute = APP_TARGET === 'admin';

        if (error.response?.status === 401) {
            if (error.config?.skipAuthRedirect) {
                return Promise.reject(error);
            }

            // Exclude restore, login, signup, register requests from triggering page redirects
            const errorUrl = String(error.config?.url || '');
            const isAuthRequest = 
                errorUrl.includes('/auth/csrf-token') ||
                errorUrl.includes('/auth/login') || 
                errorUrl.includes('/auth/admin-login') ||
                errorUrl.includes('/auth/signup') ||
                errorUrl.includes('/auth/register') ||
                errorUrl.includes('/auth/me') ||
                errorUrl.includes('/auth/admin-me');

            if (!isAuthRequest) {
                if (isAdminRoute) {
                    window.location.href = '/admin/login';
                    toast.error('Admin session expired. Please log in again.');
                } else {
                    window.location.href = localizePath('/login', getPathLanguage(window.location.pathname));
                    toast.error('Session expired. Please log in again.');
                }
            } else {
                toast.error(message);
            }
        } else if (error.response?.status === 429) {
            toast.error(message);
        } else if (error.response?.status === 403) {
            toast.error('You do not have permission to perform this action.');
        } else if (error.response?.status >= 500) {
            toast.error('Server error. Please try again later.');
        } else {
            toast.error(message);
        }

        return Promise.reject(error);
    }
);

export default api;

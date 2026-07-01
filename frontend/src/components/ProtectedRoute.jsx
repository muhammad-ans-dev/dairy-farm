/**
 * ProtectedRoute — Route guard for customer pages
 * Supports both <ProtectedRoute><Child /></ProtectedRoute> and <Route element={<ProtectedRoute />}> patterns
 */
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import LoadingSpinner from './ui/LoadingSpinner';
import { useLanguage } from '../i18n/LanguageContext';

const ProtectedRoute = ({ children, allowedRoles }) => {
    const { user, loading, isAuthenticated } = useAuth();
    const location = useLocation();
    const { localizePath } = useLanguage();

    if (loading) {
        return <LoadingSpinner fullPage />;
    }

    if (!isAuthenticated) {
        return <Navigate to={localizePath('/login')} state={{ from: location }} replace />;
    }

    if (allowedRoles && !allowedRoles.includes(user.role)) {
        return <Navigate to={localizePath('/')} replace />;
    }

    // Support both patterns: children wrapper and Outlet layout
    return children || <Outlet />;
};

export default ProtectedRoute;

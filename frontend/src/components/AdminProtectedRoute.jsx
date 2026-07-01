/**
 * AdminProtectedRoute — Route guard for admin panel (/admin/*)
 * Checks adminUser session (separate from customer session)
 * Only allows owner and manager roles
 */
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import LoadingSpinner from './ui/LoadingSpinner';
import { hasPermission } from '../utils/rolePermissions';

const AdminProtectedRoute = ({ children }) => {
    const { adminUser, loading, isAdminAuthenticated } = useAuth();
    const location = useLocation();

    if (loading) {
        return <LoadingSpinner fullPage />;
    }

    // Not authenticated as admin → redirect to admin login
    if (!isAdminAuthenticated) {
        return <Navigate to="/admin/login" state={{ from: location }} replace />;
    }

    // Only owner and manager allowed
    if (!['owner', 'manager'].includes(adminUser.role)) {
        return <Navigate to="/admin/login" replace />;
    }

    if (!hasPermission(adminUser.role, location.pathname)) {
        return <Navigate to="/admin/dashboard" replace />;
    }

    return children;
};

export default AdminProtectedRoute;

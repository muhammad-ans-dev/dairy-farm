/**
 * useRoutePrefix — Returns the correct route prefix based on current location.
 * Admin pages get '/admin', Urdu customer pages get '/ur', and English
 * customer pages get an empty prefix.
 * Use this in all CRUD pages for navigate() calls to ensure correct routing.
 */
import { useLocation } from 'react-router-dom';

export function useRoutePrefix() {
    const location = useLocation();
    const isAdmin = location.pathname.startsWith('/admin');
    if (isAdmin) return '/admin';
    return location.pathname === '/ur' || location.pathname.startsWith('/ur/') ? '/ur' : '';
}

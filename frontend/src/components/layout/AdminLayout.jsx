/**
 * AdminLayout — Master layout for admin panel
 * Wraps AdminSidebar + AdminNavbar + content area
 * Fully responsive: collapsible sidebar on desktop, drawer on mobile
 */
import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import AdminSidebar from './AdminSidebar';
import AdminNavbar from './AdminNavbar';

const AdminLayout = () => {
    const [collapsed, setCollapsed] = useState(false);
    const [mobileOpen, setMobileOpen] = useState(false);

    const toggle = () => setCollapsed((prev) => !prev);
    const openMobile = () => setMobileOpen(true);
    const closeMobile = () => setMobileOpen(false);

    return (
        <div className="min-h-screen bg-surface-100">
            <AdminSidebar
                collapsed={collapsed}
                mobileOpen={mobileOpen}
                onMobileClose={closeMobile}
            />
            <div
                className="admin-content min-h-screen flex flex-col md:transition-[margin-left] md:duration-300"
                style={{ marginLeft: 0 }}
            >
                {/* On desktop, offset by sidebar width */}
                <style>{`
                    @media (min-width: 768px) {
                        .admin-content {
                            margin-left: ${collapsed ? '4.5rem' : '16rem'} !important;
                        }
                    }
                `}</style>
                <AdminNavbar
                    collapsed={collapsed}
                    onToggle={toggle}
                    onMobileToggle={openMobile}
                />
                <main className="flex-1 p-3 sm:p-4 md:p-6">
                    <Outlet />
                </main>
            </div>
        </div>
    );
};

export default AdminLayout;

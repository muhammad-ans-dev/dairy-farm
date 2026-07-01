/**
 * AdminNavbar — Clean, professional top bar for admin panel
 * Shows time-based greeting + role badge + avatar dropdown (change password, logout)
 */
import { useState, useRef, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import AdminLanguageSwitcher from '../i18n/AdminLanguageSwitcher';
import { useAdminLanguage } from '../../i18n/admin/AdminLanguageContext';

const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 17) return 'Good Afternoon';
    return 'Good Evening';
};

const AdminNavbar = ({ onToggle, onMobileToggle }) => {
    const { adminUser, adminLogout } = useAuth();
    const { t } = useAdminLanguage();
    const navigate = useNavigate();
    const [dropdownOpen, setDropdownOpen] = useState(false);
    const dropdownRef = useRef(null);

    const handleLogout = () => {
        setDropdownOpen(false);
        adminLogout();
        navigate('/admin/login');
    };

    // Close dropdown on outside click
    useEffect(() => {
        const handleClickOutside = (e) => {
            if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
                setDropdownOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    return (
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-surface-200 shadow-sm">
            <div className="flex items-center justify-between h-14 px-4 md:px-6">
                {/* Left — Toggle + Greeting */}
                <div className="flex items-center gap-3">
                    {/* Desktop toggle */}
                    <button
                        onClick={onToggle}
                        className="hidden md:flex p-2 rounded-xl hover:bg-surface-100 text-surface-500 transition-colors"
                        aria-label="Toggle sidebar"
                    >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                        </svg>
                    </button>

                    {/* Mobile toggle */}
                    <button
                        onClick={onMobileToggle}
                        className="md:hidden p-2 rounded-xl hover:bg-surface-100 text-surface-500 transition-colors"
                        aria-label="Toggle mobile menu"
                    >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                        </svg>
                    </button>

                    {/* Greeting — single clean line */}
                    <div className="hidden sm:block">
                        <h2 className="text-sm font-semibold text-surface-800">
                            {t(getGreeting())}, {adminUser?.name?.split(' ')[0] || t('Admin')}
                        </h2>
                    </div>
                </div>

                {/* Right — Role Badge + Avatar Dropdown */}
                <div className="flex items-center gap-3">
                    <AdminLanguageSwitcher compact />

                    {/* Role Badge */}
                    <span className={`hidden sm:inline-flex px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider ${
                        adminUser?.role === 'owner'
                            ? 'bg-amber-50 text-amber-700 ring-1 ring-amber-200/60'
                            : 'bg-blue-50 text-blue-700 ring-1 ring-blue-200/60'
                    }`}>
                        {adminUser?.role === 'owner' ? t('Owner') : t('Manager')}
                    </span>

                    {/* Avatar + Dropdown */}
                    <div className="relative" ref={dropdownRef}>
                        <button
                            onClick={() => setDropdownOpen(!dropdownOpen)}
                            className="w-8 h-8 rounded-full bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center text-sm font-bold text-white shadow-sm hover:ring-2 hover:ring-amber-300/50 transition-all"
                            aria-label="Account menu"
                        >
                            {adminUser?.name?.charAt(0) || 'A'}
                        </button>

                        {dropdownOpen && (
                            <div className="absolute right-0 mt-2 w-52 bg-white rounded-xl border border-surface-200 shadow-xl shadow-surface-900/10 py-1.5 z-50 animate-fade-in-up">
                                {/* User info */}
                                <div className="px-4 py-2.5 border-b border-surface-100">
                                    <p className="text-sm font-semibold text-surface-800 truncate">{adminUser?.name}</p>
                                    <p className="text-[11px] text-surface-400 truncate">{adminUser?.email}</p>
                                </div>

                                {/* Change Password */}
                                <Link
                                    to="/admin/change-password"
                                    onClick={() => setDropdownOpen(false)}
                                    className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-surface-600 hover:bg-surface-50 hover:text-surface-800 transition-colors"
                                >
                                    <svg className="w-4 h-4 text-surface-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
                                    </svg>
                                    {t('Change Password')}
                                </Link>

                                {/* Logout */}
                                <button
                                    onClick={handleLogout}
                                    className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-red-500 hover:bg-red-50 hover:text-red-600 transition-colors"
                                >
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                                    </svg>
                                    {t('Logout')}
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </header>
    );
};

export default AdminNavbar;

/**
 * PublicNavbar — Premium navbar with Shop link, search, cart, account dropdown
 * Transparent on home hero → solid white on scroll
 */
import { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence, useScroll, useTransform } from 'framer-motion';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../hooks/useAuth';
import orderService from '../../services/orderService';
import { formatCurrency } from '../../utils/helpers';
import { getProductImage, getCategoryEmoji } from '../../utils/productImages';
import { assetImages } from '../../utils/assetImages';
import LanguageSwitcher from '../i18n/LanguageSwitcher';
import { useLanguage } from '../../i18n/LanguageContext';

const NAV_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/shop', label: 'Shop' },
  { to: '/favorites', label: 'Favorites' },
  { to: '/about', label: 'About' },
  { to: '/contact', label: 'Contact' },
  { to: '/help', label: 'Support' },
];

const SOLID_NAV_PATHS = ['/contact', '/about', '/shop', '/shop/cart', '/favorites', '/help', '/checkout', '/orders/history', '/orders/reviews', '/profile'];

const PublicNavbar = () => {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [allProducts, setAllProducts] = useState([]);
  const [accountOpen, setAccountOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { localizePath, localizeProduct, t } = useLanguage();
  const { scrollY } = useScroll();
  const accentScrollOpacity = useTransform(scrollY, [0, 80], [0.45, 1]);
  const searchRef = useRef(null);
  const accountRef = useRef(null);

  const [prevPathname, setPrevPathname] = useState(location.pathname);
  if (location.pathname !== prevPathname) {
    setPrevPathname(location.pathname);
    setMobileOpen(false);
    setSearchOpen(false);
    setAccountOpen(false);
  }

  const searchResults = searchQuery.trim()
    ? allProducts.filter((product) => {
      const p = localizeProduct(product);
      return p.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t(p.category)?.toLowerCase().includes(searchQuery.toLowerCase());
    }).slice(0, 5)
    : [];

  const { getItemCount } = useCart();
  const { isAuthenticated, user, logout } = useAuth();
  const cartCount = getItemCount();

  const currentPath = location.pathname.replace(/^\/ur(?=\/|$)/, '') || '/';
  const solidNav = SOLID_NAV_PATHS.includes(currentPath) ||
    currentPath.startsWith('/shop/') ||
    currentPath.startsWith('/orders/history/');
  const showSolidBar = scrolled || solidNav;
  const isLight = showSolidBar;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 48);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Load searchable products only when a search surface is opened.
  useEffect(() => {
    if ((!searchOpen && !mobileOpen) || allProducts.length > 0) return;
    orderService.getPublicProducts().then(setAllProducts).catch(() => {});
  }, [allProducts.length, mobileOpen, searchOpen]);

  // Close dropdowns on outside click
  useEffect(() => {
    const handler = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) setSearchOpen(false);
      if (accountRef.current && !accountRef.current.contains(e.target)) setAccountOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  /* Shop link now navigates to /shop page directly */

  const handleLogout = () => {
    logout();
    setAccountOpen(false);
    navigate(localizePath('/'));
  };

  const navShadow = solidNav
    ? '0 14px 48px -10px rgba(15,23,42,0.16), 0 0 0 1px rgba(16,185,129,0.22)'
    : '0 10px 40px -12px rgba(15,23,42,0.12), 0 0 0 1px rgba(16,185,129,0.08)';

  const linkClass = (active) => `relative px-4 py-2 rounded-xl text-sm font-semibold transition-all duration-200 ${
    active
      ? isLight ? 'bg-gradient-to-r from-primary-600 to-emerald-600 text-white shadow-md shadow-primary-600/25'
                : 'bg-white/25 text-white shadow-inner backdrop-blur-sm'
      : isLight ? 'text-surface-700 hover:text-primary-800 hover:bg-primary-50'
                : 'text-white/92 hover:text-white hover:bg-white/15'
  }`;

  const iconBtnClass = `p-2 rounded-xl transition-all duration-200 ${
    isLight ? 'text-surface-600 hover:text-primary-700 hover:bg-primary-50' : 'text-white/80 hover:text-white hover:bg-white/15'
  }`;

  return (
    <motion.nav
      initial={{ y: -100, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      className={`fixed top-0 left-0 right-0 z-50 ${solidNav ? 'ring-1 ring-primary-200/90' : ''}`}
      style={{
        backgroundColor: showSolidBar ? 'rgba(255,255,255,0.98)' : 'transparent',
        backdropFilter: showSolidBar ? 'saturate(180%) blur(18px)' : 'blur(0px)',
        WebkitBackdropFilter: showSolidBar ? 'saturate(180%) blur(18px)' : 'blur(0px)',
        boxShadow: showSolidBar ? navShadow : 'none',
        borderBottom: showSolidBar ? '1px solid rgba(16,185,129,0.2)' : '1px solid transparent',
        transition: 'background-color 0.45s ease, backdrop-filter 0.45s ease, box-shadow 0.45s ease, border-color 0.45s ease',
      }}
    >
      <motion.div
        className="absolute top-0 left-0 right-0 h-[3px] bg-gradient-to-r from-primary-600 via-emerald-500 to-teal-600 shadow-sm shadow-emerald-500/30"
        style={{ opacity: solidNav ? 1 : accentScrollOpacity }}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 md:h-[4.25rem]">
          {/* Logo */}
          <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} transition={{ type: 'spring', stiffness: 400, damping: 22 }}>
            <Link to={localizePath('/')} className="flex items-center gap-3 group z-10">
              <img
                src={assetImages.logo}
                alt="Abdullah Dairy Farm"
                className={`w-10 h-10 md:w-12 md:h-12 rounded-xl object-cover shadow-md transition-all duration-300 ${
                  isLight ? 'ring-2 ring-primary-200 shadow-lg shadow-primary-900/10' : 'ring-2 ring-white/35 shadow-lg'
                } group-hover:ring-primary-400`}
              />
              <div>
                <h1 className={`text-lg md:text-xl font-bold leading-tight transition-colors duration-300 ${isLight ? 'text-surface-900' : 'text-white drop-shadow-md'}`}>
                  {t('Abdullah Dairy')}
                </h1>
                <p className={`text-[10px] font-medium tracking-wider uppercase transition-colors duration-300 ${isLight ? 'text-primary-700 font-semibold' : 'text-emerald-200/90'}`}>
                  {t('Pure & fresh products')}
                </p>
              </div>
            </Link>
          </motion.div>

          {/* Desktop Nav */}
          <div className="hidden md:flex items-center gap-1">
            {NAV_LINKS.map((link, i) => (
              <motion.span key={link.to} initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.05 * i + 0.15, duration: 0.4, ease: [0.22, 1, 0.36, 1] }}>
                <Link to={localizePath(link.to)} className={linkClass(currentPath === link.to || (link.to === '/shop' && currentPath.startsWith('/shop')))}>
                  {t(link.label)}
                </Link>
              </motion.span>
            ))}

            {/* Search */}
            <div ref={searchRef} className="relative">
              <button onClick={() => { setSearchOpen(!searchOpen); setAccountOpen(false); }} className={iconBtnClass} aria-label="Search">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
                </svg>
              </button>
              <AnimatePresence>
                {searchOpen && (
                  <motion.div initial={{ opacity: 0, y: -8, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -8, scale: 0.95 }} transition={{ duration: 0.2 }}
                    className="absolute right-0 top-12 w-80 bg-white rounded-2xl shadow-2xl border border-surface-200 overflow-hidden z-50">
                    <div className="p-3 border-b border-surface-100">
                      <input type="text" placeholder="Search products..." value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)} autoFocus
                        className="w-full px-4 py-2.5 rounded-xl bg-surface-50 border border-surface-200 text-sm text-surface-800 placeholder-surface-400 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-400" />
                    </div>
                    {searchResults.length > 0 && (
                      <div className="max-h-[320px] overflow-y-auto hide-scrollbar">
                        {searchResults.map(rawProduct => {
                          const p = localizeProduct(rawProduct);
                          const img = getProductImage(p);
                          return (
                            <Link key={p._id} to={localizePath(`/shop/${p._id}`)}
                              className="flex items-center gap-3 px-4 py-3 hover:bg-primary-50 transition-colors border-b border-surface-100 last:border-0 group">
                              <div className="w-12 h-12 rounded-lg bg-surface-100 overflow-hidden flex-shrink-0 flex items-center justify-center">
                                {img ? (
                                  <img src={img} alt={p.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform" />
                                ) : (
                                  <span className="text-2xl">{getCategoryEmoji(p.category)}</span>
                                )}
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-[13px] font-bold text-surface-900 truncate group-hover:text-primary-700 transition-colors">{p.name}</p>
                                <div className="flex items-center gap-2 mt-0.5">
                                  <span className="text-[11px] font-extrabold uppercase text-surface-500 tracking-wider">{t(p.category)}</span>
                                  <span className="w-1 h-1 rounded-full bg-surface-300"></span>
                                  <span className="text-[12px] font-bold text-primary-600">{formatCurrency(p.price)}/{p.unit}</span>
                                </div>
                              </div>
                            </Link>
                          );
                        })}
                      </div>
                    )}
                    {searchQuery && searchResults.length === 0 && (
                      <div className="p-6 text-center text-sm text-surface-400">No products found</div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Cart */}
            <Link to={localizePath('/shop/cart')} className={`relative ${iconBtnClass}`} aria-label={t('Cart')}>
              <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 10.5V6a3.75 3.75 0 10-7.5 0v4.5m11.356-1.993l1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 01-1.12-1.243l1.264-12A1.125 1.125 0 015.513 7.5h12.974c.576 0 1.059.435 1.119 1.007zM8.625 10.5a.375.375 0 11-.75 0 .375.375 0 01.75 0zm7.5 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
              </svg>
              {cartCount > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 bg-gradient-to-r from-primary-600 to-emerald-600 text-white text-[10px] font-bold rounded-full flex items-center justify-center shadow-md">
                  {cartCount}
                </span>
              )}
            </Link>

            {/* Account — Auth-Aware */}
            {isAuthenticated ? (
              <div ref={accountRef} className="relative ml-1">
                <button onClick={() => { setAccountOpen(!accountOpen); setSearchOpen(false); }}
                  className="flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-full border border-surface-200 bg-white hover:border-primary-300 hover:shadow-md transition-all">
                  <div className="w-7 h-7 rounded-full bg-gradient-to-br from-primary-500 to-emerald-600 flex items-center justify-center text-white text-xs font-bold shadow-sm">
                    {user?.name?.charAt(0)?.toUpperCase() || 'U'}
                  </div>
                  <span className="text-sm font-semibold text-surface-700 max-w-[80px] truncate hidden lg:block">{user?.name?.split(' ')[0]}</span>
                  <svg className={`w-3.5 h-3.5 text-surface-400 transition-transform ${accountOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                  </svg>
                </button>
                <AnimatePresence>
                  {accountOpen && (
                    <motion.div initial={{ opacity: 0, y: -8, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -8, scale: 0.95 }} transition={{ duration: 0.2 }}
                      className="absolute right-0 top-12 w-56 bg-white rounded-2xl shadow-2xl border border-surface-200 overflow-hidden z-50">
                      <div className="px-4 py-3 border-b border-surface-100">
                        <p className="text-sm font-bold text-surface-800 truncate">{user?.name}</p>
                        <p className="text-xs text-surface-400 truncate">{user?.email}</p>
                      </div>
                      <div className="py-1">
                        {[
                          { to: '/orders/history', label: 'My Orders', icon: 'M9 12h3.75M9 15h3.75M9 18h3.75m3 .75H18a2.25 2.25 0 002.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 00-1.123-.08m-5.801 0c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 00.75-.75 2.25 2.25 0 00-.1-.664m-5.8 0A2.251 2.251 0 0113.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V8.25m0 0H4.875c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125V9.375c0-.621-.504-1.125-1.125-1.125H8.25zM6.75 12h.008v.008H6.75V12zm0 3h.008v.008H6.75V15zm0 3h.008v.008H6.75V18z' },
                          { to: '/favorites', label: 'Favorites', icon: 'M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733C11.285 4.876 9.623 3.75 7.688 3.75 5.098 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z' },
                          { to: '/orders/reviews', label: 'My Reviews', icon: 'M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.563.563 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z' },
                          { to: '/profile', label: 'Profile', icon: 'M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z' },
                        ].map(item => (
                          <Link key={item.to} to={localizePath(item.to)}
                            className="flex items-center gap-3 px-4 py-2.5 text-sm text-surface-700 hover:bg-primary-50 hover:text-primary-700 transition-colors">
                            <svg className="w-4 h-4 text-surface-400" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" d={item.icon} />
                            </svg>
                            {t(item.label)}
                          </Link>
                        ))}
                      </div>
                      <div className="border-t border-surface-100 py-1">
                        <button onClick={handleLogout}
                          className="flex items-center gap-3 px-4 py-2.5 w-full text-sm text-red-600 hover:bg-red-50 transition-colors">
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15m3 0l3-3m0 0l-3-3m3 3H9" />
                          </svg>
                          {t('Sign Out')}
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <Link to={localizePath('/login')} className={linkClass(currentPath === '/login')}>{t('Login')}</Link>
            )}
            <LanguageSwitcher compact />
          </div>

          {/* Mobile: cart + hamburger */}
          <div className="flex md:hidden items-center gap-2">
            <LanguageSwitcher compact dark={!isLight} />
            <Link to={localizePath('/shop/cart')} className={`relative ${iconBtnClass}`}>
              <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 10.5V6a3.75 3.75 0 10-7.5 0v4.5m11.356-1.993l1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 01-1.12-1.243l1.264-12A1.125 1.125 0 015.513 7.5h12.974c.576 0 1.059.435 1.119 1.007z" />
              </svg>
              {cartCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-gradient-to-r from-primary-600 to-emerald-600 text-white text-[9px] font-bold rounded-full flex items-center justify-center">{cartCount}</span>
              )}
            </Link>
            <button type="button" onClick={() => setMobileOpen(!mobileOpen)}
              className={`p-2 rounded-xl transition-colors z-10 ${isLight ? 'text-surface-800 hover:bg-primary-100 ring-1 ring-surface-200' : 'text-white hover:bg-white/15'}`}
              aria-label="Menu">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                {mobileOpen
                  ? <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  : <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />}
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="md:hidden bg-white border-t border-primary-200 shadow-xl shadow-surface-900/10">
            <div className="px-4 py-3 space-y-1">
              {/* Search */}
              <div className="pb-2 mb-2 border-b border-surface-100">
                <input type="text" placeholder="Search products..." value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-surface-50 border border-surface-200 text-sm text-surface-800 placeholder-surface-400 focus:outline-none focus:ring-2 focus:ring-primary-500/20" />
                {searchResults.length > 0 && (
                  <div className="mt-2 space-y-1 max-h-[250px] overflow-y-auto hide-scrollbar">
                    {searchResults.map(rawProduct => {
                      const p = localizeProduct(rawProduct);
                      const img = getProductImage(p);
                      return (
                        <Link key={p._id} to={localizePath(`/shop/${p._id}`)}
                          className="flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-primary-50 transition-colors border border-transparent hover:border-primary-100 group">
                          <div className="w-10 h-10 rounded-lg bg-surface-100 overflow-hidden flex-shrink-0 flex items-center justify-center">
                            {img ? (
                              <img src={img} alt={p.name} className="w-full h-full object-cover" />
                            ) : (
                              <span className="text-xl">{getCategoryEmoji(p.category)}</span>
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-[13px] font-bold text-surface-900 truncate group-hover:text-primary-700">{p.name}</p>
                            <p className="text-[12px] font-bold text-primary-600 mt-0.5">{formatCurrency(p.price)}</p>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
              {NAV_LINKS.map((link) => (
                <Link key={link.to} to={localizePath(link.to)}
                  className={`block px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                    currentPath === link.to
                      ? 'bg-gradient-to-r from-primary-600 to-emerald-600 text-white shadow-md'
                      : 'text-surface-700 hover:bg-primary-50'
                  }`}>
                  {t(link.label)}
                </Link>
              ))}
              {isAuthenticated ? (
                <>
                  <div className="border-t border-surface-100 pt-2 mt-2 space-y-1">
                    <Link to={localizePath('/orders/history')} className="block px-4 py-2.5 rounded-xl text-sm font-semibold text-surface-700 hover:bg-primary-50">{t('My Orders')}</Link>
                    <Link to={localizePath('/favorites')} className="block px-4 py-2.5 rounded-xl text-sm font-semibold text-surface-700 hover:bg-primary-50">{t('Favorites')}</Link>
                    <Link to={localizePath('/profile')} className="block px-4 py-2.5 rounded-xl text-sm font-semibold text-surface-700 hover:bg-primary-50">{t('Profile')}</Link>
                    <button onClick={handleLogout} className="block w-full text-left px-4 py-2.5 rounded-xl text-sm font-semibold text-red-600 hover:bg-red-50">{t('Sign Out')}</button>
                  </div>
                </>
              ) : (
                <Link to={localizePath('/login')} className="block px-4 py-2.5 rounded-xl text-sm font-semibold bg-gradient-to-r from-primary-600 to-emerald-600 text-white shadow-md text-center mt-2">
                  {t('Login')}
                </Link>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.nav>
  );
};

export default PublicNavbar;

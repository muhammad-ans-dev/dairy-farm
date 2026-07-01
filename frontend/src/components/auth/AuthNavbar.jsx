/**
 * AuthNavbar — Full-featured navbar for auth pages matching PublicNavbar aesthetic.
 * Shows all navigation links, search, cart, and auth-specific CTA.
 */
import { useState, useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useCart } from '../../context/CartContext';
import orderService from '../../services/orderService';
import { formatCurrency } from '../../utils/helpers';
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

const AuthNavbar = () => {
  const { pathname } = useLocation();
  const { localizePath, localizeProduct, t } = useLanguage();
  const currentPath = pathname.replace(/^\/ur(?=\/|$)/, '') || '/';
  const isLogin = currentPath === '/login';
  const isForgot = currentPath === '/forgot-password';
  const isReset = currentPath === '/reset-password';
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [allProducts, setAllProducts] = useState([]);
  const [prevPathname, setPrevPathname] = useState(pathname);
  if (pathname !== prevPathname) {
    setPrevPathname(pathname);
    setMobileOpen(false);
    setSearchOpen(false);
  }

  const searchResults = searchQuery.trim()
    ? allProducts.filter((product) => {
      const p = localizeProduct(product);
      return p.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t(p.category)?.toLowerCase().includes(searchQuery.toLowerCase());
    }).slice(0, 5)
    : [];
    
  const searchRef = useRef(null);
  const { getItemCount } = useCart();
  const cartCount = getItemCount();

  useEffect(() => {
    if ((!searchOpen && !mobileOpen) || allProducts.length > 0) return;
    orderService.getPublicProducts().then(setAllProducts).catch(() => {});
  }, [allProducts.length, mobileOpen, searchOpen]);

  useEffect(() => {
    const handler = (e) => { if (searchRef.current && !searchRef.current.contains(e.target)) setSearchOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const getAuthCta = () => {
    if (isForgot || isReset) return { to: '/login', label: 'Sign In', style: 'border' };
    if (isLogin) return { to: '/signup', label: 'Sign Up', style: 'filled' };
    return { to: '/login', label: 'Sign In', style: 'border' };
  };
  const cta = getAuthCta();

  return (
    <header className="fixed top-0 left-0 right-0 z-50">
      <div className="h-[3px] bg-gradient-to-r from-primary-600 via-emerald-500 to-teal-500" />
      <div className="bg-white/95 backdrop-blur-2xl border-b border-surface-200/60 shadow-lg shadow-surface-900/5"
        style={{ boxShadow: '0 10px 40px -12px rgba(15,23,42,0.1), 0 0 0 1px rgba(16,185,129,0.1)' }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          {/* Logo */}
          <Link to={localizePath('/')} className="flex items-center gap-3 group">
            <div className="relative">
              <img src={assetImages.logo} alt="Abdullah Dairy Farm"
                className="w-10 h-10 rounded-xl object-cover shadow-md ring-2 ring-primary-200 group-hover:ring-primary-400 transition-all" />
              <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-emerald-500 rounded-full ring-2 ring-white" />
            </div>
            <div>
              <span className="block text-lg font-bold text-surface-900 leading-tight">{t('Abdullah Dairy')}</span>
              <span className="block text-[10px] font-semibold text-primary-600 uppercase tracking-wider">{t('Pure & Fresh Products')}</span>
            </div>
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden md:flex items-center gap-1">
            {NAV_LINKS.map((link) => (
              <Link key={link.to} to={localizePath(link.to)}
                className="px-4 py-2 rounded-xl text-sm font-semibold text-surface-600 hover:text-primary-700 hover:bg-primary-50 transition-all">
                {t(link.label)}
              </Link>
            ))}

            {/* Search */}
            <div ref={searchRef} className="relative">
              <button onClick={() => setSearchOpen(!searchOpen)}
                className="p-2 rounded-xl text-surface-600 hover:text-primary-700 hover:bg-primary-50 transition-all" aria-label="Search">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
                </svg>
              </button>
              <AnimatePresence>
                {searchOpen && (
                  <motion.div initial={{ opacity: 0, y: -8, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -8, scale: 0.95 }}
                    className="absolute right-0 top-12 w-80 bg-white rounded-2xl shadow-2xl border border-surface-200 overflow-hidden z-50">
                    <div className="p-3 border-b border-surface-100">
                      <input type="text" placeholder="Search products..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} autoFocus
                        className="w-full px-4 py-2.5 rounded-xl bg-surface-50 border border-surface-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500/20" />
                    </div>
                    {searchResults.length > 0 && (
                      <div className="max-h-64 overflow-y-auto">
                        {searchResults.map(rawProduct => {
                          const p = localizeProduct(rawProduct);
                          return (
                          <Link key={p._id} to={localizePath(`/shop/${p._id}`)}
                            className="flex items-center gap-3 px-4 py-3 hover:bg-primary-50 transition-colors border-b border-surface-50 last:border-0">
                            <span className="text-2xl">{p.category === 'milk' ? '🥛' : p.category === 'ghee' ? '🫕' : p.category === 'cheese' ? '🧀' : '🧈'}</span>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-semibold text-surface-800 truncate">{p.name}</p>
                              <p className="text-xs text-primary-600 font-medium">{formatCurrency(p.price)}/{p.unit}</p>
                            </div>
                          </Link>
                        )})}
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
            <Link to={localizePath('/shop/cart')} className="relative p-2 rounded-xl text-surface-600 hover:text-primary-700 hover:bg-primary-50 transition-all" aria-label={t('Cart')}>
              <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 10.5V6a3.75 3.75 0 10-7.5 0v4.5m11.356-1.993l1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 01-1.12-1.243l1.264-12A1.125 1.125 0 015.513 7.5h12.974c.576 0 1.059.435 1.119 1.007z" />
              </svg>
              {cartCount > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 bg-gradient-to-r from-primary-600 to-emerald-600 text-white text-[10px] font-bold rounded-full flex items-center justify-center shadow-md">{cartCount}</span>
              )}
            </Link>

            {/* Auth CTA */}
            {cta.style === 'filled' ? (
              <Link to={localizePath(cta.to)} className="ml-2 px-5 py-2.5 rounded-xl text-sm font-bold bg-gradient-to-r from-primary-600 to-emerald-600 text-white shadow-lg shadow-primary-500/20 hover:shadow-xl transition-all">{t(cta.label)}</Link>
            ) : (
              <Link to={localizePath(cta.to)} className="ml-2 px-5 py-2.5 rounded-xl text-sm font-bold border-2 border-primary-200 text-primary-700 hover:bg-primary-50 hover:border-primary-300 transition-all">{t(cta.label)}</Link>
            )}
            <LanguageSwitcher compact />
          </nav>

          {/* Mobile */}
          <div className="flex md:hidden items-center gap-2">
            <LanguageSwitcher compact />
            <Link to={localizePath('/shop/cart')} className="relative p-2 rounded-xl text-surface-600 hover:bg-primary-50">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 10.5V6a3.75 3.75 0 10-7.5 0v4.5m11.356-1.993l1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 01-1.12-1.243l1.264-12A1.125 1.125 0 015.513 7.5h12.974c.576 0 1.059.435 1.119 1.007z" />
              </svg>
              {cartCount > 0 && <span className="absolute -top-1 -right-1 w-4 h-4 bg-gradient-to-r from-primary-600 to-emerald-600 text-white text-[9px] font-bold rounded-full flex items-center justify-center">{cartCount}</span>}
            </Link>
            <button onClick={() => setMobileOpen(!mobileOpen)} className="p-2 rounded-xl text-surface-800 hover:bg-primary-100 ring-1 ring-surface-200">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                {mobileOpen ? <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /> : <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />}
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
            className="md:hidden bg-white border-t border-primary-200 shadow-xl">
            <div className="px-4 py-3 space-y-1">
              {NAV_LINKS.map((link) => (
                <Link key={link.to} to={localizePath(link.to)} className="block px-4 py-2.5 rounded-xl text-sm font-semibold text-surface-700 hover:bg-primary-50">{t(link.label)}</Link>
              ))}
              <Link to={localizePath(cta.to)} className="block px-4 py-2.5 rounded-xl text-sm font-semibold bg-gradient-to-r from-primary-600 to-emerald-600 text-white shadow-md text-center mt-2">{t(cta.label)}</Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};

export default AuthNavbar;

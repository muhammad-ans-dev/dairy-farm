/**
 * PublicLayout — Premium layout with smooth page transitions, Navbar + Footer
 */
import { Outlet, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { useState, useEffect } from 'react';
import PublicNavbar from '../public/PublicNavbar';
import Footer from '../public/Footer';
import WhatsAppButton from '../public/WhatsAppButton';
import PromoPopup from '../public/PromoPopup';
import CookieConsentBanner from '../public/CookieConsentBanner';
import { pageTransition } from '../../motion/publicMotion';

const PublicLayout = () => {
  const location = useLocation();
  const [showTop, setShowTop] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [location.pathname]);

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 500);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <div className="min-h-screen flex flex-col overflow-x-hidden">
      <PublicNavbar />
      <AnimatePresence mode="wait">
        <motion.main
          key={location.pathname}
          className="flex-1 will-change-transform"
          variants={pageTransition}
          initial="initial"
          animate="animate"
          exit="exit"
        >
          <Outlet />
        </motion.main>
      </AnimatePresence>
      <Footer />
      <WhatsAppButton />
      <PromoPopup />
      <CookieConsentBanner />

      {/* Back to Top */}
      <motion.button
        initial={{ opacity: 0, scale: 0.5 }}
        animate={{ opacity: showTop ? 1 : 0, scale: showTop ? 1 : 0.5 }}
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        className="fixed bottom-6 left-6 z-50 w-12 h-12 rounded-full bg-gradient-to-br from-primary-600 to-emerald-600 text-white shadow-xl shadow-primary-900/30 flex items-center justify-center border-none cursor-pointer hover:from-primary-700 hover:to-emerald-700 transition-colors"
        aria-label="Back to top"
        style={{ pointerEvents: showTop ? 'auto' : 'none' }}
      >
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
        </svg>
      </motion.button>
    </div>
  );
};

export default PublicLayout;

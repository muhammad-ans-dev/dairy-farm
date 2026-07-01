/**
 * PromoPopup — Welcome modal shown once per session with special offer
 */
import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  COOKIE_CONSENT_EVENT,
  hasCookieCategoryConsent,
  hasSavedCookiePreferences,
} from '../../utils/cookieConsent';
import { assetImages } from '../../utils/assetImages';
import { shouldRememberPromo, shouldSchedulePromo } from '../../utils/promoPopupPolicy';
import { useLanguage } from '../../i18n/LanguageContext';
import BilingualHeading from '../i18n/BilingualHeading';

const PromoPopup = () => {
  const { localizePath, t } = useLanguage();
  const [show, setShow] = useState(false);
  const shownDuringVisit = useRef(false);

  useEffect(() => {
    let timer;

    const schedulePopup = () => {
      const functionalConsent = hasCookieCategoryConsent('functional');
      const canSchedule = shouldSchedulePromo({
        hasPreferences: hasSavedCookiePreferences(),
        shownDuringVisit: shownDuringVisit.current,
        functionalConsent,
        sessionMarked: Boolean(sessionStorage.getItem('promo_shown')),
      });
      if (!canSchedule || timer) return;

      timer = setTimeout(() => {
        shownDuringVisit.current = true;
        setShow(true);
        if (shouldRememberPromo(functionalConsent)) sessionStorage.setItem('promo_shown', '1');
        timer = undefined;
      }, 3500);
    };

    schedulePopup();
    window.addEventListener(COOKIE_CONSENT_EVENT, schedulePopup);

    return () => {
      clearTimeout(timer);
      window.removeEventListener(COOKIE_CONSENT_EVENT, schedulePopup);
    };
  }, []);

  if (!show) return null;

  return (
    <AnimatePresence>
      {show && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShow(false)}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[60]"
          />
          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.85, y: 30 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.85, y: 30 }}
            transition={{ type: 'spring', stiffness: 300, damping: 25 }}
            className="fixed inset-0 flex items-center justify-center z-[61] p-4 pointer-events-none"
          >
            <div className="relative bg-white rounded-3xl shadow-2xl max-w-md w-full overflow-hidden pointer-events-auto">
              {/* Top gradient bar */}
              <div className="h-2 bg-gradient-to-r from-primary-600 via-emerald-500 to-teal-500" />

              {/* Close button */}
              <button
                onClick={() => setShow(false)}
                className="absolute top-4 right-4 w-8 h-8 rounded-full bg-surface-100 hover:bg-surface-200 flex items-center justify-center text-surface-500 hover:text-surface-700 transition-colors z-10"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>

              {/* Content */}
              <div className="px-8 pt-8 pb-6 text-center">
                {/* Logo */}
                <div className="w-16 h-16 rounded-2xl overflow-hidden ring-4 ring-primary-100 shadow-lg mx-auto mb-5">
                  <img src={assetImages.logo} alt="Abdullah Dairy" className="w-full h-full object-cover" />
                </div>

                <p className="text-primary-600 font-bold text-xs uppercase tracking-[0.2em] mb-2">
                  {t('Welcome to Abdullah Dairy')}
                </p>
                <h2 className="text-2xl font-extrabold text-surface-900 mb-3 leading-tight">
                  <BilingualHeading
                    english="Fresh Dairy, Delivered Daily"
                    urdu="تازہ ڈیری، روزانہ آپ تک"
                    englishHighlight="Delivered Daily"
                    urduHighlight="روزانہ آپ تک"
                    highlightClassName="text-transparent bg-clip-text bg-gradient-to-r from-primary-600 to-emerald-600"
                  />
                </h2>
                <p className="text-surface-500 text-sm leading-relaxed mb-6">
                  {t('100% organic dairy products from our farm to your doorstep. Enjoy free delivery on orders above PKR 1,000!')}
                </p>

                {/* Offer Badge */}
                <div className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-primary-50 to-emerald-50 border border-primary-200 rounded-full mb-6">
                  <span className="text-lg">🚚</span>
                  <span className="text-sm font-bold text-primary-700">{t('Free Delivery on 1000+ Orders')}</span>
                </div>

                {/* CTA */}
                <div className="flex flex-col sm:flex-row gap-3">
                  <Link
                    to={localizePath('/#products')}
                    onClick={() => {
                      setShow(false);
                      setTimeout(() => document.getElementById('products')?.scrollIntoView({ behavior: 'smooth' }), 100);
                    }}
                    className="flex-1 py-3 px-6 bg-gradient-to-r from-primary-600 to-emerald-600 text-white font-bold rounded-xl shadow-lg shadow-primary-500/20 hover:shadow-xl transition-all text-sm text-center no-underline"
                  >
                    Shop Now →
                  </Link>
                  <button
                    onClick={() => setShow(false)}
                    className="flex-1 py-3 px-6 border border-surface-200 text-surface-600 font-semibold rounded-xl hover:bg-surface-50 transition-colors text-sm"
                  >
                    Maybe Later
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

export default PromoPopup;

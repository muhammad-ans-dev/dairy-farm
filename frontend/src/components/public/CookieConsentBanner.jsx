import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  getCookiePreferences,
  hasSavedCookiePreferences,
  saveCookiePreferences,
} from '../../utils/cookieConsent';
import { useLanguage } from '../../i18n/LanguageContext';

const categories = [
  {
    key: 'essential',
    title: 'Essential cookies',
    desc: 'Required for secure login, cart, checkout, and basic site security.',
    locked: true,
  },
  {
    key: 'functional',
    title: 'Functional cookies',
    desc: 'Remember helpful choices like whether a welcome offer was already shown.',
  },
  {
    key: 'analytics',
    title: 'Analytics cookies',
    desc: 'Help us understand site usage if analytics tools are added later.',
  },
  {
    key: 'marketing',
    title: 'Marketing cookies',
    desc: 'Used only if advertising or remarketing tools are added later.',
  },
];

const Toggle = ({ checked, disabled, onChange }) => (
  <button
    type="button"
    onClick={() => !disabled && onChange(!checked)}
    disabled={disabled}
    className={`relative h-6 w-11 rounded-full transition-colors ${
      checked ? 'bg-primary-600' : 'bg-surface-300'
    } ${disabled ? 'cursor-not-allowed opacity-80' : 'cursor-pointer'}`}
    aria-pressed={checked}
  >
    <span
      className={`absolute left-0 top-1 h-4 w-4 rounded-full bg-white shadow-sm transition-transform ${
        checked ? 'translate-x-5' : 'translate-x-1'
      }`}
    />
  </button>
);

const CookieConsentBanner = () => {
  const { localizePath } = useLanguage();
  const [visible, setVisible] = useState(() => !hasSavedCookiePreferences());
  const [manageOpen, setManageOpen] = useState(false);
  const [preferences, setPreferences] = useState(getCookiePreferences);

  const acceptAll = () => {
    saveCookiePreferences({
      essential: true,
      functional: true,
      analytics: true,
      marketing: true,
    });
    setVisible(false);
    setManageOpen(false);
  };

  const essentialOnly = () => {
    saveCookiePreferences({
      essential: true,
      functional: false,
      analytics: false,
      marketing: false,
    });
    setVisible(false);
    setManageOpen(false);
  };

  const saveChoices = () => {
    saveCookiePreferences(preferences);
    setVisible(false);
    setManageOpen(false);
  };

  const updatePreference = (key, value) => {
    setPreferences((prev) => ({
      ...prev,
      [key]: value,
      essential: true,
    }));
  };

  if (!visible && !manageOpen) return null;

  return (
    <>
      <AnimatePresence>
        {visible && (
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 30 }}
            className="fixed inset-x-4 bottom-4 z-[70] mx-auto max-w-5xl"
          >
            <div className="rounded-2xl border border-surface-200 bg-white/95 p-4 shadow-2xl shadow-surface-900/15 backdrop-blur-xl">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div className="max-w-2xl">
                  <p className="text-sm font-bold text-surface-900">Cookie preferences</p>
                  <p className="mt-1 text-sm leading-relaxed text-surface-600">
                    We use essential cookies and similar storage to keep the site secure and working. Optional cookies are used only with your permission.
                  </p>
                  <Link to={localizePath('/cookies')} className="mt-2 inline-flex text-xs font-semibold text-primary-700 hover:text-primary-800">
                    Read cookie policy
                  </Link>
                </div>
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  <button
                    type="button"
                    onClick={essentialOnly}
                    className="rounded-xl border border-surface-300 px-4 py-2.5 text-sm font-semibold text-surface-700 transition-colors hover:bg-surface-50"
                  >
                    Essential only
                  </button>
                  <button
                    type="button"
                    onClick={() => setManageOpen(true)}
                    className="rounded-xl border border-primary-200 bg-primary-50 px-4 py-2.5 text-sm font-semibold text-primary-700 transition-colors hover:bg-primary-100"
                  >
                    Manage choices
                  </button>
                  <button
                    type="button"
                    onClick={acceptAll}
                    className="rounded-xl bg-gradient-to-r from-primary-600 to-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-primary-500/20 transition-all hover:shadow-xl"
                  >
                    Accept all
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {manageOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[80] flex items-center justify-center bg-surface-950/50 p-4 backdrop-blur-sm"
            onClick={() => setManageOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              onClick={(event) => event.stopPropagation()}
              className="w-full max-w-xl rounded-2xl bg-white shadow-2xl"
            >
              <div className="border-b border-surface-100 p-5">
                <p className="text-lg font-bold text-surface-900">Manage cookie choices</p>
                <p className="mt-1 text-sm text-surface-500">
                  Essential cookies stay on because the website cannot work securely without them.
                </p>
              </div>
              <div className="max-h-[60vh] space-y-3 overflow-y-auto p-5">
                {categories.map((category) => (
                  <div key={category.key} className="rounded-xl border border-surface-200 p-4">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="text-sm font-bold text-surface-800">{category.title}</p>
                        <p className="mt-1 text-sm leading-relaxed text-surface-500">{category.desc}</p>
                      </div>
                      <Toggle
                        checked={Boolean(preferences[category.key])}
                        disabled={category.locked}
                        onChange={(value) => updatePreference(category.key, value)}
                      />
                    </div>
                  </div>
                ))}
              </div>
              <div className="flex flex-col gap-2 border-t border-surface-100 p-5 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={essentialOnly}
                  className="rounded-xl border border-surface-300 px-4 py-2.5 text-sm font-semibold text-surface-700 hover:bg-surface-50"
                >
                  Essential only
                </button>
                <button
                  type="button"
                  onClick={saveChoices}
                  className="rounded-xl bg-primary-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-primary-700"
                >
                  Save choices
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default CookieConsentBanner;

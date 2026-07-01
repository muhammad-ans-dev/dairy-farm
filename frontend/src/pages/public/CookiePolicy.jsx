import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  getCookiePreferences,
  saveCookiePreferences,
} from '../../utils/cookieConsent';
import { useLanguage } from '../../i18n/LanguageContext';

const cookieRows = [
  {
    name: 'customer_token',
    type: 'HttpOnly cookie',
    category: 'Essential',
    purpose: 'Keeps a customer securely signed in.',
    expires: 'Usually up to 30 days or when you log out.',
  },
  {
    name: 'admin_token',
    type: 'HttpOnly cookie',
    category: 'Essential',
    purpose: 'Keeps authorised staff securely signed in to the admin portal.',
    expires: 'Usually up to 12 hours or when staff log out.',
  },
  {
    name: 'dairy_csrf_token',
    type: 'Cookie',
    category: 'Essential',
    purpose: 'Protects signed-in actions from unauthorised requests from other websites.',
    expires: 'Usually up to 24 hours or when browser cookies are cleared.',
  },
  {
    name: 'dairy_cart',
    type: 'Local storage',
    category: 'Essential',
    purpose: 'Keeps cart items available while shopping and checking out.',
    expires: 'Until the cart is cleared or browser storage is cleared.',
  },
  {
    name: 'dairy_last_activity',
    type: 'Session storage',
    category: 'Essential',
    purpose: 'Supports inactivity timeout for account security.',
    expires: 'When the browser session ends.',
  },
  {
    name: 'resetEmail',
    type: 'Session storage',
    category: 'Essential',
    purpose: 'Temporarily supports the password reset flow.',
    expires: 'When reset finishes or the browser session ends.',
  },
  {
    name: 'dairy_cookie_preferences',
    type: 'Local storage',
    category: 'Essential',
    purpose: 'Remembers your cookie choices.',
    expires: 'Until you change settings or clear browser storage.',
  },
  {
    name: 'promo_shown',
    type: 'Session storage',
    category: 'Functional',
    purpose: 'Remembers if the welcome offer was shown in this session.',
    expires: 'When the browser session ends.',
  },
];

const optionalCategories = [
  {
    key: 'functional',
    title: 'Functional cookies',
    desc: 'Allow small convenience features, such as remembering whether a welcome offer was already shown.',
  },
  {
    key: 'analytics',
    title: 'Analytics cookies',
    desc: 'Not currently used. If added later, these would help measure page visits and improve the website.',
  },
  {
    key: 'marketing',
    title: 'Marketing cookies',
    desc: 'Not currently used. If added later, these would support advertising or remarketing.',
  },
];

const Toggle = ({ checked, onChange }) => (
  <button
    type="button"
    onClick={() => onChange(!checked)}
    className={`relative h-6 w-11 rounded-full transition-colors ${checked ? 'bg-primary-600' : 'bg-surface-300'}`}
    aria-pressed={checked}
  >
    <span
      className={`absolute left-0 top-1 h-4 w-4 rounded-full bg-white shadow-sm transition-transform ${
        checked ? 'translate-x-5' : 'translate-x-1'
      }`}
    />
  </button>
);

const CookiePolicy = () => {
  const { localizePath } = useLanguage();
  const [preferences, setPreferences] = useState(getCookiePreferences);
  const [saved, setSaved] = useState(false);

  const updatePreference = (key, value) => {
    setPreferences((prev) => ({
      ...prev,
      [key]: value,
      essential: true,
    }));
    setSaved(false);
  };

  const saveChoices = () => {
    const next = saveCookiePreferences(preferences);
    setPreferences(next);
    setSaved(true);
  };

  return (
    <div className="bg-[#f8fafb]">
      <section
        className="relative overflow-hidden pt-32 pb-16 md:pt-40 md:pb-20"
        style={{ background: 'linear-gradient(135deg, #064e3b 0%, #0f766e 42%, #0f172a 100%)' }}
      >
        <div className="mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-3 text-xs font-bold uppercase tracking-[0.25em] text-emerald-300"
          >
            Privacy Settings
          </motion.p>
          <motion.h1
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.08 }}
            className="text-3xl font-extrabold leading-tight text-white md:text-5xl"
          >
            Cookie Policy
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.16 }}
            className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-white/70 md:text-base"
          >
            This page explains what cookies and similar browser storage Abdullah Dairy Farm uses and lets you update optional cookie choices.
          </motion.p>
        </div>
      </section>

      <section className="py-12 md:py-16">
        <div className="mx-auto max-w-5xl space-y-8 px-4 sm:px-6 lg:px-8">
          <div className="rounded-2xl border border-surface-200 bg-white p-6 shadow-sm">
            <h2 className="text-xl font-bold text-surface-900">Your choices</h2>
            <p className="mt-2 text-sm leading-relaxed text-surface-600">
              Essential cookies and storage are always on because they are needed for login, cart, checkout, and security. Optional categories stay off unless you allow them.
            </p>
            <div className="mt-5 space-y-3">
              <div className="rounded-xl border border-surface-200 p-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-sm font-bold text-surface-800">Essential cookies</p>
                    <p className="mt-1 text-sm text-surface-500">Always on. The website cannot work securely without these.</p>
                  </div>
                  <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">Always on</span>
                </div>
              </div>
              {optionalCategories.map((category) => (
                <div key={category.key} className="rounded-xl border border-surface-200 p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-sm font-bold text-surface-800">{category.title}</p>
                      <p className="mt-1 text-sm leading-relaxed text-surface-500">{category.desc}</p>
                    </div>
                    <Toggle
                      checked={Boolean(preferences[category.key])}
                      onChange={(value) => updatePreference(category.key, value)}
                    />
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={saveChoices}
                className="rounded-xl bg-primary-600 px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-primary-700"
              >
                Save cookie settings
              </button>
              {saved && <span className="text-sm font-semibold text-emerald-700">Cookie settings saved.</span>}
            </div>
          </div>

          <div className="rounded-2xl border border-surface-200 bg-white p-6 shadow-sm">
            <h2 className="text-xl font-bold text-surface-900">Cookies and storage we use</h2>
            <div className="mt-5 overflow-hidden rounded-xl border border-surface-200">
              <div className="hidden grid-cols-[1fr_1fr_1fr_2fr_1.2fr] gap-0 bg-surface-50 text-xs font-bold uppercase tracking-wider text-surface-500 lg:grid">
                <div className="p-3">Name</div>
                <div className="p-3">Type</div>
                <div className="p-3">Category</div>
                <div className="p-3">Purpose</div>
                <div className="p-3">Expires</div>
              </div>
              <div className="divide-y divide-surface-100">
                {cookieRows.map((row) => (
                  <div key={row.name} className="grid gap-2 p-4 text-sm lg:grid-cols-[1fr_1fr_1fr_2fr_1.2fr] lg:gap-0 lg:p-0">
                    <div className="font-semibold text-surface-800 lg:p-3">{row.name}</div>
                    <div className="text-surface-500 lg:p-3">{row.type}</div>
                    <div className="lg:p-3">
                      <span className="rounded-full bg-primary-50 px-2.5 py-1 text-xs font-bold text-primary-700">
                        {row.category}
                      </span>
                    </div>
                    <div className="text-surface-600 lg:p-3">{row.purpose}</div>
                    <div className="text-surface-500 lg:p-3">{row.expires}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-surface-200 bg-white p-6 shadow-sm">
            <h2 className="text-xl font-bold text-surface-900">Third-party services</h2>
            <p className="mt-2 text-sm leading-relaxed text-surface-600">
              Google Sign-In is available on login and signup pages. If you choose to use it, Google may process information according to its own privacy terms. We do not currently use analytics, advertising pixels, or remarketing tags on the public website.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <Link
              to={localizePath('/')}
              className="rounded-xl border border-surface-300 px-5 py-2.5 text-center text-sm font-semibold text-surface-700 transition-colors hover:bg-white"
            >
              Back to home
            </Link>
            <Link
              to={localizePath('/contact')}
              className="rounded-xl bg-gradient-to-r from-primary-600 to-emerald-600 px-5 py-2.5 text-center text-sm font-bold text-white shadow-lg shadow-primary-500/20"
            >
              Contact us
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};

export default CookiePolicy;

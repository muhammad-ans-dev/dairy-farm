/**
 * Footer — Premium footer matching the emerald dashboard theme with real farm data
 */
import { Link } from 'react-router-dom';
import { assetImages } from '../../utils/assetImages';
import { useLanguage } from '../../i18n/LanguageContext';

const Footer = () => {
  const { localizePath, t } = useLanguage();

  return (
    <footer className="relative overflow-hidden">
      {/* Main Footer */}
      <div className="bg-gradient-to-br from-surface-900 via-surface-800 to-[#064e3b] pt-16 pb-10">
        {/* Decorative dots */}
        <div className="absolute inset-0 opacity-[0.03] pointer-events-none"
          style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E\")" }}
        />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
            {/* Brand */}
            <div>
              <Link to={localizePath('/')} className="flex items-center gap-3 mb-5 group no-underline">
                <img
                  src={assetImages.logo}
                  alt="Abdullah Dairy Farm"
                  className="w-12 h-12 rounded-xl object-cover ring-2 ring-primary-500/30 shadow-lg group-hover:ring-primary-400 transition-all"
                />
                <div>
                  <h4 className="text-white font-bold text-lg leading-tight">Abdullah Dairy</h4>
                  <p className="text-emerald-400/80 text-[11px] font-semibold tracking-wider uppercase">Pure &amp; Fresh</p>
                </div>
              </Link>
              <p className="text-surface-400 text-sm leading-relaxed mb-5">
                Serving the community with premium quality dairy products since our founding.
                Pure milk, desi ghee, cream, and more — delivered fresh daily.
              </p>
              <div className="flex gap-2">
                {[
                  { icon: 'M24 4.557c-.883.392-1.832.656-2.828.775 1.017-.609 1.798-1.574 2.165-2.724-.951.564-2.005.974-3.127 1.195-.897-.957-2.178-1.555-3.594-1.555-3.179 0-5.515 2.966-4.797 6.045-4.091-.205-7.719-2.165-10.148-5.144-1.29 2.213-.669 5.108 1.523 6.574-.806-.026-1.566-.247-2.229-.616-.054 2.281 1.581 4.415 3.949 4.89-.693.188-1.452.232-2.224.084.626 1.956 2.444 3.379 4.6 3.419-2.07 1.623-4.678 2.348-7.29 2.04 2.179 1.397 4.768 2.212 7.548 2.212 9.142 0 14.307-7.721 13.995-14.646.962-.695 1.797-1.562 2.457-2.549z', label: 'Twitter' },
                  { icon: 'M9 8h-3v4h3v12h5v-12h3.642l.358-4h-4v-1.667c0-.955.192-1.333 1.115-1.333h2.885v-5h-3.808c-3.596 0-5.192 1.583-5.192 4.615v3.385z', label: 'Facebook' },
                  { icon: 'M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z', label: 'Instagram' },
                ].map(({ icon, label }) => (
                  <a
                    key={label}
                    href="#"
                    aria-label={label}
                    className="w-9 h-9 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center text-surface-400 hover:bg-primary-600 hover:text-white hover:border-primary-500 transition-all no-underline"
                  >
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d={icon} /></svg>
                  </a>
                ))}
              </div>
            </div>

            {/* Quick Links */}
            <div>
              <h5 className="text-white font-bold text-sm uppercase tracking-wider mb-5 flex items-center gap-2">
                <span className="w-5 h-px bg-primary-500" />
                Quick Links
              </h5>
              <div className="space-y-2.5">
                {[
                  { to: '/', label: 'Home' },
                  { to: '/about', label: 'About Us' },
                  { to: '/contact', label: 'Contact Us' },
                  { to: '/help', label: 'Support' },
                  { to: '/cookies', label: 'Cookie Policy' },
                  { to: '/login', label: 'Customer Login' },
                  { to: '/signup', label: 'Create Account' },
                ].map((link) => (
                  <Link
                    key={link.to}
                    to={localizePath(link.to)}
                    className="flex items-center gap-2 text-surface-400 hover:text-primary-400 text-sm transition-colors no-underline group"
                  >
                    <svg className="w-3 h-3 text-primary-600 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                    {t(link.label)}
                  </Link>
                ))}
              </div>
            </div>

            {/* Contact Info */}
            <div>
              <h5 className="text-white font-bold text-sm uppercase tracking-wider mb-5 flex items-center gap-2">
                <span className="w-5 h-px bg-primary-500" />
                Contact Info
              </h5>
              <div className="space-y-4">
                {[
                  { icon: 'M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z', icon2: 'M15 11a3 3 0 11-6 0 3 3 0 016 0z', label: 'Chak Bedi, Pakpattan,\nPunjab, Pakistan' },
                  { icon: 'M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z', label: '+92 305 9555773' },
                  { icon: 'M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z', label: 'abdullahfareed535@gmail.com' },
                ].map((item, i) => (
                  <div key={i} className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-lg bg-primary-600/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <svg className="w-4 h-4 text-primary-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d={item.icon} />
                        {item.icon2 && <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d={item.icon2} />}
                      </svg>
                    </div>
                    <span className="text-surface-400 text-sm leading-relaxed whitespace-pre-line">{item.label}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Business Hours */}
            <div>
              <h5 className="text-white font-bold text-sm uppercase tracking-wider mb-5 flex items-center gap-2">
                <span className="w-5 h-px bg-primary-500" />
                Business Hours
              </h5>
              <div className="space-y-3">
                {[
                  { day: 'Monday – Friday', time: '08:00 AM – 07:30 PM' },
                  { day: 'Saturday', time: '08:00 AM – 12:00 PM' },
                  { day: 'Sunday', time: 'Open (Reduced Hours)' },
                ].map((h) => (
                  <div key={h.day} className="border-b border-white/5 pb-3 last:border-b-0">
                    <p className="text-surface-400 text-xs mb-1">{h.day}</p>
                    <p className="text-white text-sm font-semibold">{h.time}</p>
                  </div>
                ))}
              </div>

              {/* Newsletter mini */}
              <div className="mt-6">
                <p className="text-surface-400 text-xs mb-2">Subscribe for updates</p>
                <div className="flex">
                  <input
                    type="email"
                    placeholder="Email address"
                    className="flex-1 min-w-0 px-3 py-2 bg-white/5 border border-white/10 rounded-l-lg text-sm text-white placeholder-surface-500 outline-none focus:border-primary-500 transition-colors"
                  />
                  <button className="px-4 py-2 bg-gradient-to-r from-primary-600 to-emerald-600 text-white text-sm font-semibold rounded-r-lg hover:from-primary-700 hover:to-emerald-700 transition-all border-none cursor-pointer">
                    Go
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Copyright */}
      <div className="bg-surface-900 border-t border-white/5 py-4">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-2 text-xs text-surface-500">
            <p>© {new Date().getFullYear()} <Link to={localizePath('/')} className="text-primary-400 hover:text-primary-300 no-underline font-semibold">{t('Abdullah Dairy Farm')}</Link>. {t('All rights reserved.')}</p>
            <p>
              {t('Managed by')}{' '}
              <span className="text-surface-400 font-semibold">Rao Farid Ullah Khan</span>
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;

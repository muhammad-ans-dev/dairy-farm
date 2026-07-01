/**
 * Contact — Premium contact page with form, real farm contact details, map, and CTA
 */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { staggerContainer, staggerItem } from '../../motion/publicMotion';
import api from '../../services/api';
import websiteContentService from '../../services/websiteContentService';
import { useLanguage } from '../../i18n/LanguageContext';

const DEFAULT_MAP_EMBED_URL = 'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d110042.89396846921!2d73.26804045!3d30.34879975!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3922b62cd8205b4d%3A0x546c60d7862a9e17!2sPakpattan%2C%20Punjab%2C%20Pakistan!5e0!3m2!1sen!2s!4v1700000000000!5m2!1sen!2s';

const Contact = () => {
  const { language, localizePath, t } = useLanguage();
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [submitted, setSubmitted] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [websiteContent, setWebsiteContent] = useState(null);
  const contactContent = websiteContent?.content || {};
  const heroContent = contactContent.hero || {};
  const formContent = contactContent.form || {};
  const ctaContent = contactContent.cta || {};
  const mapEmbedUrl = contactContent.mapEmbedUrl || DEFAULT_MAP_EMBED_URL;

  useEffect(() => {
    websiteContentService.getPublicPage('contact', language)
      .then(setWebsiteContent)
      .catch(() => {});
  }, [language]);

  const handleChange = (e) => setForm((p) => ({ ...p, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSending(true);
    setError('');
    try {
      await api.post('/contact', form);
      setSubmitted(true);
      setForm({ name: '', email: '', subject: '', message: '' });
    } catch (err) {
      setError(t(err.response?.data?.message || 'Failed to send message. Please try again.'));
    } finally {
      setSending(false);
    }
  };

  const defaultContactInfo = [
    {
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
      ),
      title: 'Our Location',
      details: ['Chak Bedi, Pakpattan', 'Punjab, Pakistan'],
    },
    {
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
        </svg>
      ),
      title: 'Call Us',
      details: ['+92 305 9555773'],
    },
    {
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
        </svg>
      ),
      title: 'Email Us',
      details: ['abdullahfareed535@gmail.com'],
    },
    {
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
      title: 'Business Hours',
      details: ['Mon–Fri: 8:00 AM – 7:30 PM', 'Sat: 8:00 AM – 12:00 PM', 'Sun: Open (Reduced)'],
    },
  ];
  const contactInfo = defaultContactInfo.map((item, index) => ({
    ...item,
    title: contactContent.contactCards?.[index]?.title || item.title,
    details: contactContent.contactCards?.[index]?.details?.length
      ? contactContent.contactCards[index].details
      : item.details,
  }));

  const inputCls =
    'w-full px-4 py-4 bg-surface-50 border border-surface-200/80 rounded-xl text-sm text-surface-800 placeholder-surface-400 outline-none focus:bg-white focus:border-primary-500 focus:ring-4 focus:ring-primary-500/15 hover:border-primary-300/80 transition-all shadow-sm';

  return (
    <div>
      {/* ─── Page Header ─── */}
      <section
        className="relative pt-32 pb-20 md:pt-40 md:pb-28 overflow-hidden"
        style={{
          background: 'linear-gradient(135deg, #064e3b 0%, #0f766e 40%, #0f172a 100%)',
        }}
      >
        <div className="absolute inset-0 opacity-[0.03] pointer-events-none"
          style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E\")" }}
        />
        <div className="absolute top-0 right-0 w-80 h-80 bg-primary-500/10 rounded-full blur-[80px]" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center">
          <motion.p
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1, duration: 0.5 }}
            className="text-emerald-400 font-bold text-xs uppercase tracking-[0.25em] mb-3"
          >
            {heroContent.eyebrow || 'Get In Touch'}
          </motion.p>
          <motion.h1
            initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="text-4xl md:text-6xl font-extrabold text-white mb-5"
          >
            {heroContent.title || 'Contact Us'}
          </motion.h1>
          <motion.nav
            initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            transition={{ delay: 0.35 }}
            className="flex items-center justify-center gap-2 text-sm"
          >
            <Link to={localizePath('/')} className="text-white/70 hover:text-primary-400 no-underline transition-colors">{t('Home')}</Link>
            <svg className="w-4 h-4 text-white/30" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
            <span className="text-primary-400 font-semibold">{t('Contact')}</span>
          </motion.nav>
        </div>
      </section>

      {/* ─── Contact Cards ─── */}
      <section className="py-16 md:py-20 page-brand-bg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.05 }}
            variants={staggerContainer(0.1)}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 -mt-28 relative z-20"
          >
            {contactInfo.map((item, index) => (
              <motion.div
                key={`contact-card-${index}`}
                variants={staggerItem}
                whileHover={{ y: -10 }}
                className="relative bg-white/80 backdrop-blur-xl p-8 rounded-3xl border border-white hover:border-primary-200 shadow-lg hover:shadow-[0_30px_60px_rgba(16,185,129,0.15)] transition-all duration-500 text-center group cursor-default overflow-hidden"
              >
                {/* Background glow accent */}
                <div className="absolute -top-10 -right-10 w-32 h-32 bg-primary-100 rounded-full blur-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                <div className="absolute inset-0 bg-gradient-to-b from-transparent to-primary-50/30 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />

                <div className="relative z-10 w-16 h-16 rounded-2xl bg-gradient-to-br from-white to-primary-50 flex items-center justify-center mx-auto mb-6 text-primary-600 shadow-[0_8px_16px_rgba(0,0,0,0.05)] border border-primary-100 group-hover:bg-gradient-to-br group-hover:from-primary-600 group-hover:to-emerald-600 group-hover:text-white group-hover:shadow-[0_15px_30px_rgba(16,185,129,0.3)] group-hover:scale-110 group-hover:-rotate-6 transition-all duration-500 ring-4 ring-white">
                  {item.icon}
                </div>
                <h5 className="relative z-10 text-xl font-extrabold text-surface-900 mb-3 group-hover:text-primary-700 transition-colors duration-300">{item.title}</h5>
                <div className="relative z-10 space-y-1">
                  {item.details.map((d, i) => (
                    <p key={i} className="text-sm text-surface-600 leading-relaxed font-semibold group-hover:text-surface-800 transition-colors duration-300">{d}</p>
                  ))}
                </div>
                {/* Bottom line */}
                <div className="absolute bottom-0 left-0 right-0 h-1.5 bg-gradient-to-r from-primary-400 to-emerald-400 transform scale-x-0 origin-center group-hover:scale-x-100 transition-transform duration-500 ease-out" />
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ─── Form + Map ─── */}
      <section className="py-16 md:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.1 }}
            variants={staggerContainer(0.08)}
            className="text-center max-w-2xl mx-auto mb-14"
          >
            <motion.p
              variants={staggerItem}
              className="flex items-center justify-center gap-2 text-primary-600 font-bold text-xs uppercase tracking-[0.2em] mb-3"
            >
              <span className="w-8 h-px bg-primary-500" />
              {formContent.eyebrow || 'Contact Form'}
              <span className="w-8 h-px bg-primary-500" />
            </motion.p>
            <motion.h2 variants={staggerItem} className="text-3xl md:text-4xl font-extrabold text-surface-900 mb-4">
              {formContent.title || 'Send Us a'}{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary-600 to-emerald-600">
                {formContent.highlight || 'Message'}
              </span>
            </motion.h2>
            <motion.p variants={staggerItem} className="text-surface-500 leading-relaxed">
              {formContent.description || "Have a question about our products or want to place a bulk order? We'd love to hear from you."}
            </motion.p>
          </motion.div>

          <div className="grid grid-cols-1 lg:grid-cols-5 gap-10">
            {/* Form */}
            <motion.div
              initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.15 }}
              variants={staggerContainer(0.08, 0.1)}
              className="lg:col-span-3"
            >
              <div className="glass-card p-8 rounded-2xl">
                {submitted && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mb-6 p-4 bg-primary-50 border border-primary-200 rounded-xl flex items-center gap-3"
                  >
                    <div className="w-8 h-8 rounded-full bg-primary-600 flex items-center justify-center flex-shrink-0">
                      <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                    </div>
                    <p className="text-sm text-primary-800 font-medium">Thank you! Your message has been sent successfully. We'll get back to you soon.</p>
                  </motion.div>
                )}

                {error && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl"
                  >
                    <p className="text-sm text-red-700 font-medium">{error}</p>
                  </motion.div>
                )}

                <form onSubmit={handleSubmit}>
                  <motion.div variants={staggerItem} className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                    <input
                      type="text" name="name" value={form.name} onChange={handleChange}
                      className={inputCls} placeholder={t('Your Name')} required
                    />
                    <input
                      type="email" name="email" value={form.email} onChange={handleChange}
                      className={inputCls} placeholder={t('Your Email')} required
                    />
                  </motion.div>
                  <motion.div variants={staggerItem} className="mb-4">
                    <input
                      type="text" name="subject" value={form.subject} onChange={handleChange}
                      className={inputCls} placeholder={t('Subject')} required
                    />
                  </motion.div>
                  <motion.div variants={staggerItem} className="mb-6">
                    <textarea
                      name="message" value={form.message} onChange={handleChange}
                      className={`${inputCls} min-h-[180px] resize-y`}
                      placeholder={t('Write your message here...')} required
                    />
                  </motion.div>
                  <motion.div variants={staggerItem}>
                    <button
                      type="submit"
                      disabled={sending}
                      className="inline-flex items-center gap-2 px-8 py-3.5 bg-gradient-to-r from-primary-600 to-emerald-600 text-white rounded-full font-semibold text-sm shadow-lg shadow-primary-600/25 hover:shadow-xl hover:from-primary-700 hover:to-emerald-700 transition-all border-none cursor-pointer disabled:opacity-60"
                    >
                      {sending ? (
                        <>
                          <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                          {t('Sending...')}
                        </>
                      ) : (
                        <>
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" /></svg>
                          {t('Send Message')}
                        </>
                      )}
                    </button>
                  </motion.div>
                </form>
              </div>
            </motion.div>

            {/* Map */}
            <motion.div
              initial={{ opacity: 0, x: 30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.3, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              className="lg:col-span-2"
            >
              <div className="glass-card rounded-2xl overflow-hidden h-full min-h-[400px]">
                <iframe
                  title={t('Abdullah Dairy Farm Location')}
                  src={mapEmbedUrl}
                  className="w-full h-full min-h-[400px] border-0"
                  allowFullScreen
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ─── Quick CTA ─── */}
      <section
        className="relative py-20 overflow-hidden"
        style={{
          background: 'linear-gradient(135deg, #064e3b 0%, #0f766e 40%, #0f172a 100%)',
        }}
      >
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[400px] h-[400px] bg-primary-500/10 rounded-full blur-[100px]" />
        <motion.div
          initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.3 }}
          variants={staggerContainer(0.1)}
          className="max-w-3xl mx-auto px-4 text-center relative z-10"
        >
          <motion.h2 variants={staggerItem} className="text-3xl md:text-4xl font-extrabold text-white mb-4">
            {ctaContent.title || 'Prefer to call?'}
          </motion.h2>
          <motion.p variants={staggerItem} className="text-white/70 text-lg mb-8">
            {ctaContent.description || 'Reach us directly for immediate orders and inquiries.'}
          </motion.p>
          <motion.div variants={staggerItem}>
            <a
              href={`tel:${ctaContent.phone || '+923059555773'}`}
              className="inline-flex items-center gap-3 px-10 py-4 bg-gradient-to-r from-primary-500 to-emerald-500 text-white rounded-full font-bold text-lg shadow-xl shadow-emerald-900/30 hover:shadow-2xl transition-all no-underline"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" /></svg>
              {ctaContent.phoneText || '+92 305 9555773'}
            </a>
          </motion.div>
        </motion.div>
      </section>
    </div>
  );
};

export default Contact;

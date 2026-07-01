/**
 * Services — Premium service cards with animated icons, glow effects,
 * hover transforms, and scroll-triggered reveal animations
 */
import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { staggerContainer, staggerItem } from '../../motion/publicMotion';
import { useLanguage } from '../../i18n/LanguageContext';

const useInView = (threshold = 0.12) => {
  const ref = useRef(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const obs = new IntersectionObserver(([e]) => { if (e.isIntersecting) setInView(true); }, { threshold });
    if (ref.current) obs.observe(ref.current);
    return () => obs.disconnect();
  }, [threshold]);
  return [ref, inView];
};

const defaultServices = [
  {
    title: 'Premium Animal Care',
    desc: 'Our cattle receive the best veterinary care, nutritious feed, and comfortable shelters to ensure premium health and productivity.',
    gradient: 'from-emerald-500 to-teal-500',
    shadow: 'shadow-emerald-500/20',
    icon: (
      <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 000-6.364 4.5 4.5 0 00-6.364 0L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
      </svg>
    ),
  },
  {
    title: 'Hygienic Milking',
    desc: 'State-of-the-art milking processes with strict sanitation protocols — ensuring every drop is pure, fresh, and safe.',
    gradient: 'from-primary-500 to-emerald-500',
    shadow: 'shadow-primary-500/20',
    icon: (
      <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
      </svg>
    ),
  },
  {
    title: 'Daily Delivery',
    desc: 'Fresh dairy products delivered to your doorstep every morning. Reliable service across Pakpattan and surrounding areas.',
    gradient: 'from-teal-500 to-cyan-500',
    shadow: 'shadow-teal-500/20',
    icon: (
      <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 10V3L4 14h7v7l9-11h-7z" />
      </svg>
    ),
  },
  {
    title: 'Quality Guarantee',
    desc: '100% organic and natural products. No preservatives, no chemicals — just pure dairy the way nature intended.',
    gradient: 'from-green-500 to-emerald-500',
    shadow: 'shadow-green-500/20',
    icon: (
      <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
      </svg>
    ),
  },
];

const Services = ({ content = {} }) => {
  const { t } = useLanguage();
  const [ref, visible] = useInView(0.1);
  const services = defaultServices.map((service, index) => ({
    ...service,
    title: content.cards?.[index]?.title || service.title,
    desc: content.cards?.[index]?.desc || service.desc,
  }));

  return (
    <section ref={ref} className="py-24 md:py-32 relative overflow-hidden">
      {/* Subtle background pattern */}
      <div className="absolute inset-0 opacity-[0.02] pointer-events-none"
        style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg width='40' height='40' viewBox='0 0 40 40' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M20 20.5V18H0v-2h20v-2H0v-2h20v-2H0V8h20V6H0V4h20V2H0V0h22v20h2V0h2v20h2V0h2v20h2V0h2v20h2V0h2v22H20v-1.5z' fill='%23059669' fill-opacity='1' fill-rule='evenodd'/%3E%3C/svg%3E\")" }}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
        {/* Header */}
        <motion.div
          initial="hidden"
          animate={visible ? 'visible' : 'hidden'}
          variants={staggerContainer(0.08)}
          className="text-center max-w-2xl mx-auto mb-16"
        >
          <motion.p
            variants={staggerItem}
            className="flex items-center justify-center gap-2 text-primary-600 font-bold text-xs uppercase tracking-[0.2em] mb-3"
          >
            <span className="w-8 h-px bg-primary-500" />
            {content.eyebrow || t('Our Services')}
            <span className="w-8 h-px bg-primary-500" />
          </motion.p>
          <motion.h2
            variants={staggerItem}
            className="text-3xl md:text-4xl font-extrabold text-surface-900 mb-4"
          >
            {content.title || t('What We')}{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary-600 to-emerald-600">
              {content.highlight || t('Offer')}
            </span>
          </motion.h2>
          <motion.p
            variants={staggerItem}
            className="text-surface-500 leading-relaxed"
          >
            {content.description || t('From farm management to doorstep delivery, we provide end-to-end dairy services with a focus on quality, hygiene, and customer satisfaction.')}
          </motion.p>
        </motion.div>

        {/* Service Cards */}
        <motion.div
          initial="hidden"
          animate={visible ? 'visible' : 'hidden'}
          variants={staggerContainer(0.12, 0.15)}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6"
        >
          {services.map((s) => (
            <motion.div
              key={s.title}
              variants={staggerItem}
              whileHover={{
                y: -12,
                scale: 1.03,
                transition: { type: 'spring', stiffness: 400, damping: 25 },
              }}
              whileTap={{ scale: 0.98 }}
              className="glass-card p-7 rounded-2xl cursor-default group relative overflow-hidden"
            >
              {/* Glow effect on hover */}
              <div className={`absolute -top-20 -right-20 w-40 h-40 rounded-full bg-gradient-to-br ${s.gradient} opacity-0 group-hover:opacity-10 transition-opacity duration-500 blur-2xl`} />

              {/* Animated icon */}
              <motion.div
                className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${s.gradient} text-white flex items-center justify-center mb-6 shadow-lg ${s.shadow} relative z-10 transition-all duration-500 group-hover:shadow-[0_10px_25px_rgba(16,185,129,0.3)]`}
                whileHover={{ rotate: 12, scale: 1.15 }}
                transition={{ type: 'spring', stiffness: 300, damping: 15 }}
              >
                {s.icon}
              </motion.div>

              <h5 className="text-lg font-bold text-surface-800 mb-2 relative z-10 group-hover:text-primary-700 transition-colors duration-300">{t(s.title)}</h5>
              <p className="text-sm text-surface-500 leading-relaxed relative z-10 group-hover:text-surface-700 transition-colors duration-300">{t(s.desc)}</p>

              {/* Bottom accent line */}
              <div className={`absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r ${s.gradient} transform origin-left scale-x-0 group-hover:scale-x-100 transition-transform duration-500 ease-out`} />
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
};

export default Services;

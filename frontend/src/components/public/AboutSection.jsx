/**
 * AboutSection — Premium about section with image reveal, parallax images,
 * animated feature cards, and smooth scroll-triggered animations
 */
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { staggerContainer, staggerItem, scaleReveal, slideInRight } from '../../motion/publicMotion';
import { assetImages } from '../../utils/assetImages';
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

const defaultFeatures = [
  {
    icon: (
      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
      </svg>
    ),
    title: 'Premium Livestock',
    desc: 'Carefully bred and well-maintained cattle for the highest quality milk production.',
  },
  {
    icon: (
      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
      </svg>
    ),
    title: 'Pure Products',
    desc: 'Fresh milk, desi ghee, cream, butter, and cottage cheese — 100% organic.',
  },
];

const AboutSection = ({ content = {} }) => {
  const { localizePath, t } = useLanguage();
  const [ref, visible] = useInView(0.1);
  const features = defaultFeatures.map((feature, index) => ({
    ...feature,
    title: content.features?.[index]?.title || feature.title,
    desc: content.features?.[index]?.desc || feature.desc,
  }));

  return (
    <section ref={ref} className="py-24 md:py-32 page-brand-bg overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          {/* ── Images ── */}
          <motion.div
            initial="hidden"
            animate={visible ? 'visible' : 'hidden'}
            variants={staggerContainer(0.2)}
            className="relative"
          >
            <motion.div variants={scaleReveal} className="grid grid-cols-2 gap-5">
              <div className="rounded-2xl overflow-hidden shadow-2xl shadow-surface-900/15 group">
                <motion.img
                  src={assetImages.farm1}
                  alt="Abdullah Dairy Farm"
                  className="w-full h-52 md:h-72 object-cover"
                  whileHover={{ scale: 1.08 }}
                  transition={{ duration: 0.6 }}
                />
              </div>
              <div className="rounded-2xl overflow-hidden shadow-2xl shadow-surface-900/15 mt-12 group">
                <motion.img
                  src={assetImages.farm2}
                  alt="Farm cattle"
                  className="w-full h-52 md:h-72 object-cover"
                  whileHover={{ scale: 1.08 }}
                  transition={{ duration: 0.6 }}
                />
              </div>
            </motion.div>

            {/* Experience badge */}
            <motion.div
              initial={{ opacity: 0, scale: 0.5, y: 30 }}
              animate={visible ? { opacity: 1, scale: 1, y: 0 } : {}}
              transition={{ delay: 0.6, duration: 0.7, type: 'spring', stiffness: 200 }}
              className="absolute -bottom-6 left-1/2 -translate-x-1/2 z-10"
            >
              <div className="glass-card px-8 py-5 text-center shadow-2xl shadow-primary-900/15 border-2 border-primary-100">
                <motion.div
                  className="text-4xl font-extrabold text-primary-700"
                  animate={visible ? { scale: [1, 1.15, 1] } : {}}
                  transition={{ delay: 1, duration: 0.5 }}
                >
                  25+
                </motion.div>
                <div className="text-[10px] font-bold text-surface-500 uppercase tracking-[0.2em] mt-1">
                  {t('Years Experience')}
                </div>
              </div>
            </motion.div>

            {/* Decorative ring */}
            <motion.div
              className="absolute -top-6 -left-6 w-24 h-24 rounded-full border-2 border-primary-200/30"
              animate={visible ? { rotate: 360 } : {}}
              transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
            />
            <motion.div
              className="absolute -bottom-10 -right-4 w-16 h-16 rounded-full bg-primary-500/10"
              animate={visible ? { scale: [1, 1.3, 1] } : {}}
              transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
            />
          </motion.div>

          {/* ── Content ── */}
          <motion.div
            initial="hidden"
            animate={visible ? 'visible' : 'hidden'}
            variants={staggerContainer(0.1, 0.2)}
          >
            <motion.p
              variants={slideInRight}
              className="flex items-center gap-2 text-primary-600 font-bold text-xs uppercase tracking-[0.2em] mb-3"
            >
              <span className="w-8 h-px bg-primary-500" />
              {content.eyebrow || t('About Us')}
            </motion.p>
            <motion.h2
              variants={slideInRight}
              className="text-3xl md:text-4xl font-extrabold text-surface-900 mb-5 leading-tight"
            >
              {content.title || t('Farm Fresh Dairy By')}{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary-600 to-emerald-600">
                {content.highlight || t('Abdullah Dairy Farm')}
              </span>
            </motion.h2>
            <motion.p
              variants={staggerItem}
              className="text-surface-600 leading-relaxed mb-8"
            >
              {content.description || (
                <>
                  Founded by <strong className="text-surface-800">Rao Farid Ullah Khan</strong>, Abdullah Dairy Farm
                  has been serving the community of Chak Bedi, Pakpattan with pure, organic dairy products.
                  Our commitment to quality animal care, hygienic milking, and traditional farming ensures
                  every product is fresh, nutritious, and delivered to your doorstep daily.
                </>
              )}
            </motion.p>

            {/* Feature cards with hover effects */}
            <motion.div
              variants={staggerContainer(0.15)}
              className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8"
            >
              {features.map((f) => (
                <motion.div
                  key={f.title}
                  variants={staggerItem}
                  whileHover={{ y: -6, scale: 1.02 }}
                  className="bg-white/60 backdrop-blur-md p-6 rounded-2xl border border-white/40 group cursor-default hover:shadow-[0_12px_30px_rgba(16,185,129,0.15)] hover:bg-white hover:border-primary-200/50 transition-all duration-300 relative overflow-hidden"
                >
                  <div className="absolute inset-0 bg-gradient-to-br from-primary-50/0 to-emerald-50/0 group-hover:from-primary-50/80 group-hover:to-emerald-50/80 transition-colors duration-500 z-0" />
                  <div className="relative z-10 w-12 h-12 rounded-xl bg-gradient-to-br from-primary-600 to-emerald-600 text-white flex items-center justify-center mb-4 shadow-lg shadow-primary-600/20 group-hover:scale-110 group-hover:-rotate-6 transition-all duration-300">
                    {f.icon}
                  </div>
                  <h5 className="relative z-10 text-base font-bold text-surface-800 mb-2 group-hover:text-primary-700 transition-colors duration-300">{t(f.title)}</h5>
                  <p className="relative z-10 text-sm text-surface-500 leading-relaxed group-hover:text-surface-700 transition-colors duration-300">{t(f.desc)}</p>
                  <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-primary-400 to-emerald-400 transform origin-left scale-x-0 group-hover:scale-x-100 transition-transform duration-500 ease-out z-20" />
                </motion.div>
              ))}
            </motion.div>

            <motion.div variants={staggerItem}>
              <Link
                to={localizePath('/about')}
                className="group inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-primary-600 to-emerald-600 text-white rounded-full font-semibold text-sm shadow-lg shadow-primary-600/25 hover:shadow-xl transition-all no-underline"
              >
                {content.buttonText || t('Learn More About Us')}
                <svg className="w-4 h-4 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                </svg>
              </Link>
            </motion.div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};

export default AboutSection;

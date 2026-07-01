/**
 * About — Premium cinematic about page with rich imagery, timeline,
 * animated counters, parallax sections, and team showcase
 */
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useScroll, useTransform } from 'framer-motion';
import { staggerContainer, staggerItem } from '../../motion/publicMotion';
import websiteContentService from '../../services/websiteContentService';
import { useLanguage } from '../../i18n/LanguageContext';
import { assetImages } from '../../utils/assetImages';
import BilingualHeading from '../../components/i18n/BilingualHeading';

/* ── Intersection Observer hook ── */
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

/* ── Animated counter ── */
const AnimatedCounter = ({ target, suffix = '', duration = 2000 }) => {
  const [count, setCount] = useState(0);
  const [counterRef, counterVisible] = useInView(0.5);
  const hasAnimated = useRef(false);

  useEffect(() => {
    if (!counterVisible || hasAnimated.current) return;
    hasAnimated.current = true;
    const start = performance.now();
    const step = (now) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setCount(Math.floor(eased * target));
      if (progress < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, [counterVisible, target, duration]);

  return <span ref={counterRef}>{count}{suffix}</span>;
};

const About = () => {
  const { language, localizePath, t } = useLanguage();
  const [storyRef, storyVisible] = useInView(0.1);
  const [valuesRef, valuesVisible] = useInView(0.1);
  const [timelineRef, timelineVisible] = useInView(0.08);
  const [teamRef, teamVisible] = useInView(0.1);
  const [ctaRef, ctaVisible] = useInView(0.15);
  const [websiteContent, setWebsiteContent] = useState(null);
  const aboutContent = websiteContent?.content || {};
  const heroContent = aboutContent.hero || {};
  const storyContent = aboutContent.story || {};
  const valuesContent = aboutContent.values || {};
  const ctaContent = aboutContent.cta || {};

  // Parallax for hero
  const heroRef = useRef(null);
  const { scrollYProgress: heroScroll } = useScroll({ target: heroRef, offset: ['start start', 'end start'] });
  const heroY = useTransform(heroScroll, [0, 1], [0, 120]);

  useEffect(() => {
    websiteContentService.getPublicPage('about', language)
      .then(setWebsiteContent)
      .catch(() => {});
  }, [language]);

  const storyFacts = storyContent.facts?.length ? storyContent.facts : [
    { label: 'Founded by', value: 'Rao Farid Ullah Khan' },
    { label: 'Location', value: 'Chak Bedi, Pakpattan' },
    { label: 'Specialty', value: '100% Organic Dairy' },
    { label: 'Delivered Daily', value: 'To Your Doorstep' },
  ];

  const values = [
    {
      icon: (
        <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
        </svg>
      ),
      title: 'Organic First',
      desc: 'All our dairy products are 100% organic — no chemicals, no preservatives, no hormones. Just pure, natural goodness.',
      color: 'from-emerald-500 to-green-600',
      hover: 'hover:border-emerald-400/0 hover:shadow-[0_8px_30px_rgba(16,185,129,0.25)] before:bg-gradient-to-br before:from-emerald-500 before:to-emerald-600',
    },
    {
      icon: (
        <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
        </svg>
      ),
      title: 'Trust & Transparency',
      desc: 'We believe in honest farming. Visit our farm to see firsthand how we raise our cattle and prepare your dairy.',
      color: 'from-teal-500 to-cyan-600',
      hover: 'hover:border-teal-400/0 hover:shadow-[0_8px_30px_rgba(20,184,166,0.25)] before:bg-gradient-to-br before:from-teal-500 before:to-teal-600',
    },
    {
      icon: (
        <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
        </svg>
      ),
      title: 'Community Focus',
      desc: 'We serve Pakpattan and surrounding areas, building lasting relationships with families who depend on us daily.',
      color: 'from-blue-500 to-indigo-600',
      hover: 'hover:border-blue-400/0 hover:shadow-[0_8px_30px_rgba(59,130,246,0.25)] before:bg-gradient-to-br before:from-blue-500 before:to-blue-600',
    },
    {
      icon: (
        <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
        </svg>
      ),
      title: 'Quality Standards',
      desc: 'From milking to packaging — every product goes through strict quality checks. Hygiene is our top priority.',
      color: 'from-amber-500 to-orange-600',
      hover: 'hover:border-amber-400/0 hover:shadow-[0_8px_30px_rgba(245,158,11,0.25)] before:bg-gradient-to-br before:from-amber-500 before:to-amber-600',
    },
  ];
  const valueCards = valuesContent.cards || [];
  const editableValues = values.map((value, index) => ({
    ...value,
    title: valueCards[index]?.title || value.title,
    desc: valueCards[index]?.desc || value.desc,
  }));

  const timeline = [
    { year: '2000', title: 'The Beginning', desc: 'Rao Farid Ullah Khan starts Abdullah Dairy Farm with a small herd in Chak Bedi, Pakpattan.' },
    { year: '2008', title: 'Expanding the Herd', desc: 'Farm grows to 50+ cattle. First commercial-scale milk production begins serving surrounding villages.' },
    { year: '2015', title: 'Going Organic', desc: 'Transition to 100% organic farming — no artificial hormones, certified natural feed and pasturing methods.' },
    { year: '2020', title: 'Product Diversification', desc: 'Launch of desi ghee, cream, butter, and cottage cheese product lines alongside fresh milk.' },
    { year: '2026', title: 'Digital Transformation', desc: 'Introduction of digital farm management system with online ordering, delivery tracking, and quality analytics.' },
  ];

  return (
    <div>
      {/* ─── Cinematic Page Header ─── */}
      <section
        ref={heroRef}
        className="relative pt-32 pb-24 md:pt-44 md:pb-36 overflow-hidden"
        style={{
          background: 'linear-gradient(135deg, #064e3b 0%, #0f766e 40%, #0f172a 100%)',
        }}
      >
        {/* Animated bg elements */}
        <motion.div style={{ y: heroY }} className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-primary-500/8 rounded-full blur-[120px]" />
          <div className="absolute bottom-0 left-0 w-96 h-96 bg-emerald-600/10 rounded-full blur-[80px]" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-72 h-72 bg-teal-400/5 rounded-full blur-[60px]" />
        </motion.div>

        {/* Subtle grid pattern */}
        <div className="absolute inset-0 opacity-[0.03] pointer-events-none"
          style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E\")" }}
        />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center">
          <motion.div
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.1, type: 'spring', stiffness: 200, damping: 15 }}
            className="w-20 h-20 rounded-2xl overflow-hidden ring-4 ring-white/10 shadow-2xl mx-auto mb-6"
          >
            <img src={assetImages.logo} alt="Abdullah Dairy Farm" className="w-full h-full object-cover" />
          </motion.div>
          <motion.p
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2, duration: 0.5 }}
            className="text-emerald-400 font-bold text-xs uppercase tracking-[0.3em] mb-3"
          >
            {heroContent.eyebrow || t('Est. 2000 · Chak Bedi, Pakpattan')}
          </motion.p>
          <motion.h1
            initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="text-4xl md:text-6xl font-extrabold text-white mb-5 leading-tight"
          >
            {heroContent.title || 'Our Story, Our'}{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-300 to-teal-300">
              {heroContent.highlight || 'Passion'}
            </span>
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.45, duration: 0.5 }}
            className="text-white/60 text-lg max-w-xl mx-auto leading-relaxed"
          >
            {heroContent.subtitle || t('25+ years of dedication to pure, organic dairy — from our family to yours.')}
          </motion.p>
          <motion.nav
            initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            transition={{ delay: 0.6 }}
            className="flex items-center justify-center gap-2 text-sm mt-6"
          >
            <Link to={localizePath('/')} className="text-white/50 hover:text-primary-400 no-underline transition-colors">{t('Home')}</Link>
            <svg className="w-3.5 h-3.5 text-white/20" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
            <span className="text-primary-400 font-semibold">{t('About')}</span>
          </motion.nav>
        </div>

        {/* Bottom fade */}
        <div className="absolute bottom-0 left-0 right-0 h-16 bg-gradient-to-t from-[#f8fafb] to-transparent" />
      </section>

      {/* ─── Stats Ribbon ─── */}
      <section className="relative -mt-10 z-20 max-w-5xl mx-auto px-4">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="bg-white/80 backdrop-blur-xl rounded-2xl p-6 md:p-8 shadow-[0_30px_60px_rgba(16,185,129,0.12)] border border-white/60 grid grid-cols-2 md:grid-cols-4 gap-6 relative z-10"
        >
          {[
            { value: 25, suffix: '+', label: 'Years Experience' },
            { value: 150, suffix: '+', label: 'Cattle Heads' },
            { value: 500, suffix: '+', label: 'Happy Families' },
            { value: 5, suffix: '+', label: 'Product Lines' },
          ].map((stat, i) => (
            <div key={stat.label} className="text-center">
              <div className="text-3xl md:text-4xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-primary-600 to-emerald-600">
                <AnimatedCounter target={stat.value} suffix={stat.suffix} duration={2000 + i * 300} />
              </div>
              <p className="text-xs font-semibold text-surface-500 uppercase tracking-wider mt-1">{stat.label}</p>
            </div>
          ))}
        </motion.div>
      </section>

      {/* ─── Our Story ─── */}
      <section ref={storyRef} className="py-20 md:py-28">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-14 items-center">
            {/* Images — Creative Layout */}
            <motion.div
              initial="hidden" animate={storyVisible ? 'visible' : 'hidden'} variants={staggerContainer(0.15)}
              className="relative"
            >
              <div className="grid grid-cols-12 gap-4">
                <motion.div variants={staggerItem} className="col-span-7 rounded-2xl overflow-hidden shadow-xl shadow-surface-900/10">
                  <img src={assetImages.farm1} alt="Abdullah Dairy Farm" loading="lazy" decoding="async" className="w-full h-64 md:h-80 object-cover hover:scale-105 transition-transform duration-700" />
                </motion.div>
                <motion.div variants={staggerItem} className="col-span-5 rounded-2xl overflow-hidden shadow-xl shadow-surface-900/10 mt-12">
                  <img src={assetImages.farm2} alt="Farm cattle" loading="lazy" decoding="async" className="w-full h-52 md:h-68 object-cover hover:scale-105 transition-transform duration-700" />
                </motion.div>
                <motion.div variants={staggerItem} className="col-span-5 col-start-2 rounded-2xl overflow-hidden shadow-xl shadow-surface-900/10 -mt-6">
                  <img src="/assets/carousel-1.jpg" alt="Fresh dairy" className="w-full h-40 md:h-48 object-cover hover:scale-105 transition-transform duration-700" />
                </motion.div>
              </div>

              {/* Floating badge */}
              <motion.div
                variants={staggerItem}
                className="absolute -bottom-4 right-4 md:right-12 glass-card px-6 py-4 rounded-2xl text-center shadow-2xl shadow-primary-900/15 border border-primary-100/50"
              >
                <div className="text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-primary-600 to-emerald-600">
                  <AnimatedCounter target={25} suffix="+" />
                </div>
                <div className="text-[10px] font-bold text-surface-500 uppercase tracking-widest mt-0.5">Years of Excellence</div>
              </motion.div>

              {/* Decorative ring */}
              <div className="absolute -top-6 -left-6 w-24 h-24 rounded-full border-2 border-primary-200/30 pointer-events-none" />
            </motion.div>

            {/* Content */}
            <motion.div initial="hidden" animate={storyVisible ? 'visible' : 'hidden'} variants={staggerContainer(0.1, 0.15)}>
              <motion.p
                variants={staggerItem}
                className="flex items-center gap-2 text-primary-600 font-bold text-xs uppercase tracking-[0.2em] mb-3"
              >
                <span className="w-8 h-px bg-primary-500" />
                {storyContent.eyebrow || 'Our Story'}
              </motion.p>
              <motion.h2 variants={staggerItem} className="text-3xl md:text-4xl font-extrabold text-surface-900 mb-5 leading-tight">
                {storyContent.title || 'The Heart Behind'}{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary-600 to-emerald-600">
                  {storyContent.highlight || 'Abdullah Dairy Farm'}
                </span>
              </motion.h2>
              <motion.p variants={staggerItem} className="text-surface-600 leading-relaxed mb-4">
                {storyContent.paragraphs?.[0] || t('Founded by Rao Farid Ullah Khan in Chak Bedi, Pakpattan, Abdullah Dairy Farm started as a small family operation with a handful of cattle and a passion for delivering pure, fresh dairy products to the local community.')}
              </motion.p>
              <motion.p variants={staggerItem} className="text-surface-600 leading-relaxed mb-4">
                {storyContent.paragraphs?.[1] || t("Over 25 years, we've grown into one of the most trusted dairy farms in the region. Our success is built on unwavering commitment to quality, ethical animal care, and transparent farming practices that our customers can see and trust.")}
              </motion.p>
              <motion.p variants={staggerItem} className="text-surface-600 leading-relaxed mb-6">
                {storyContent.paragraphs?.[2] || t('Today, we serve hundreds of families daily with fresh milk, desi ghee, cream, butter, and cottage cheese — all produced organically on our farm and delivered right to your doorstep.')}
              </motion.p>

              <motion.div variants={staggerItem} className="grid grid-cols-2 gap-3 mb-6">
                {storyFacts.map((info) => (
                  <div key={info.label} className="bg-gradient-to-br from-primary-50/60 to-emerald-50/60 p-3 rounded-xl border border-primary-100/30">
                    <p className="text-[10px] font-bold text-primary-600 uppercase tracking-wider mb-0.5">{info.label}</p>
                    <p className="text-sm font-bold text-surface-800">{info.value}</p>
                  </div>
                ))}
              </motion.div>

              <motion.div variants={staggerItem}>
                <Link
                  to={localizePath('/contact')}
                  className="inline-flex items-center gap-2 px-7 py-3.5 bg-gradient-to-r from-primary-600 to-emerald-600 text-white rounded-full font-semibold text-sm shadow-lg shadow-primary-600/25 hover:shadow-xl hover:-translate-y-0.5 transition-all no-underline"
                >
                  Get In Touch
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                  </svg>
                </Link>
              </motion.div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ─── Full-width Image Banner ─── */}
      <section className="relative h-72 md:h-96 overflow-hidden">
        <motion.div
          initial={{ scale: 1.1 }}
          whileInView={{ scale: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
          className="absolute inset-0"
        >
          <img
            src="/assets/carousel-2.jpg"
            alt="Abdullah Dairy Farm"
            className="w-full h-full object-cover"
          />
        </motion.div>
        <div className="absolute inset-0 bg-gradient-to-r from-emerald-900/80 via-emerald-900/50 to-transparent" />
        <div className="absolute inset-0 flex items-center">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.7 }}
              className="max-w-lg"
            >
              <p className="text-emerald-300 font-bold text-xs uppercase tracking-[0.2em] mb-2">{t('Our Promise')}</p>
              <h3 className="text-3xl md:text-4xl font-extrabold text-white leading-tight mb-3">
                {t('From Our Farm to Your Family’s Table')}
              </h3>
              <p className="text-white/70 text-sm leading-relaxed">
                {t('Every drop of milk, every pat of butter — crafted with love on our farm and delivered fresh, every single day.')}
              </p>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ─── Our Values ─── */}
      <section ref={valuesRef} className="py-20 md:py-28">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial="hidden" animate={valuesVisible ? 'visible' : 'hidden'} variants={staggerContainer(0.08)}
            className="text-center max-w-2xl mx-auto mb-16"
          >
            <motion.p
              variants={staggerItem}
              className="flex items-center justify-center gap-2 text-primary-600 font-bold text-xs uppercase tracking-[0.2em] mb-3"
            >
              <span className="w-8 h-px bg-primary-500" />
              {valuesContent.eyebrow || 'Our Values'}
              <span className="w-8 h-px bg-primary-500" />
            </motion.p>
            <motion.h2 variants={staggerItem} className="text-3xl md:text-4xl font-extrabold text-surface-900 mb-4">
              {valuesContent.title || 'What We'}{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary-600 to-emerald-600">
                {valuesContent.highlight || 'Believe In'}
              </span>
            </motion.h2>
            <motion.p variants={staggerItem} className="text-surface-500 leading-relaxed">
              Our values guide every decision — from how we raise our cattle to how we deliver to your doorstep.
            </motion.p>
          </motion.div>

          <motion.div
            initial="hidden" animate={valuesVisible ? 'visible' : 'hidden'} variants={staggerContainer(0.1, 0.2)}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6"
          >
            {editableValues.map((v) => (
              <motion.div
                key={v.title}
                variants={staggerItem}
                whileHover={{ y: -8, transition: { duration: 0.3 } }}
                className={`relative bg-white p-6 rounded-2xl border border-surface-200/60 transition-all duration-300 cursor-default group overflow-hidden ${v.hover}
                  before:absolute before:inset-0 before:opacity-0 hover:before:opacity-100 before:transition-opacity before:duration-500 z-10`}
              >
                {/* Content wrapper relative so it stays above the 'before' background */}
                <div className="relative z-20 transition-colors duration-300">
                  <div className={`w-14 h-14 rounded-xl bg-gradient-to-br ${v.color} flex items-center justify-center text-white mb-4 shadow-lg shadow-surface-900/10 group-hover:scale-110 group-hover:bg-white group-hover:text-surface-900 transition-all duration-500`}>
                    {/* Switch icon color context mechanically on hover if needed, but keeping it simple using CSS filters or white backgrounds works great */}
                    {v.icon}
                  </div>
                  <h5 className="text-lg font-bold text-surface-800 group-hover:text-white transition-colors duration-300 mb-2">{v.title}</h5>
                  <p className="text-sm text-surface-500 group-hover:text-white/80 transition-colors duration-300 leading-relaxed">{v.desc}</p>
                </div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ─── Timeline ─── */}
      <section ref={timelineRef} className="py-20 md:py-28 page-brand-bg">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial="hidden" animate={timelineVisible ? 'visible' : 'hidden'} variants={staggerContainer(0.08)}
            className="text-center max-w-2xl mx-auto mb-16"
          >
            <motion.p
              variants={staggerItem}
              className="flex items-center justify-center gap-2 text-primary-600 font-bold text-xs uppercase tracking-[0.2em] mb-3"
            >
              <span className="w-8 h-px bg-primary-500" />
              {t('Our Journey')}
              <span className="w-8 h-px bg-primary-500" />
            </motion.p>
            <motion.h2 variants={staggerItem} className="text-3xl md:text-4xl font-extrabold text-surface-900">
              <BilingualHeading
                english="A Legacy of Excellence"
                urdu="بہترین معیار کی دیرینہ روایت"
                englishHighlight="Excellence"
                urduHighlight="بہترین معیار"
                highlightClassName="text-transparent bg-clip-text bg-gradient-to-r from-primary-600 to-emerald-600"
              />
            </motion.h2>
          </motion.div>

          <div className="relative">
            {/* Vertical line */}
            <div className="absolute left-6 md:left-1/2 md:-translate-x-0.5 top-0 bottom-0 w-0.5 bg-gradient-to-b from-primary-300 via-primary-500 to-emerald-500 rounded-full" />

            {timeline.map((item, idx) => {
              const isLeft = idx % 2 === 0;
              return (
                <motion.div
                  key={item.year}
                  initial={{ opacity: 0, y: 30, x: isLeft ? -20 : 20 }}
                  animate={timelineVisible ? { opacity: 1, y: 0, x: 0 } : {}}
                  transition={{ delay: 0.15 + idx * 0.12, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                  className={`relative flex items-center gap-6 mb-16 last:mb-0 pl-16 md:pl-0 ${isLeft ? 'md:flex-row md:pr-[52%]' : 'md:flex-row-reverse md:pl-[52%] md:pr-0'} group`}
                >
                  {/* Glowing Dot */}
                  <div className="absolute left-4 md:left-1/2 md:-translate-x-1/2 w-6 h-6 rounded-full bg-white border-[4px] border-primary-200 group-hover:border-primary-500 group-hover:shadow-[0_0_20px_rgba(16,185,129,0.5)] z-20 transition-all duration-500" />
                  <div className="absolute left-4 md:left-1/2 md:-translate-x-1/2 w-6 h-6 rounded-full bg-primary-500/30 group-hover:animate-ping z-10" />

                  {/* Card */}
                  <div className="bg-white/80 backdrop-blur-md rounded-2xl p-7 flex-1 shadow-md hover:shadow-[0_20px_40px_rgba(16,185,129,0.15)] transition-all duration-500 relative overflow-hidden group-hover:-translate-y-1">
                    <div className="absolute inset-0 border-2 border-transparent group-hover:border-primary-400/50 rounded-2xl transition-colors duration-500 pointer-events-none" />
                    <div className="absolute bottom-0 left-0 right-0 h-1.5 bg-gradient-to-r from-primary-400 to-emerald-400 transform scale-x-0 origin-left group-hover:scale-x-100 transition-transform duration-500 ease-out" />
                    
                    <span className="inline-block px-4 py-1.5 bg-primary-50 text-primary-700 text-[10px] font-black tracking-widest uppercase rounded-full mb-4 shadow-sm group-hover:bg-gradient-to-r group-hover:from-primary-600 group-hover:to-emerald-600 group-hover:text-white transition-all duration-500 flex-shrink-0">
                      {item.year}
                    </span>
                    <h4 className="text-xl font-extrabold text-surface-900 mb-2 group-hover:text-primary-700 transition-colors duration-300">{item.title}</h4>
                    <p className="text-sm text-surface-500 leading-relaxed font-medium group-hover:text-surface-700 transition-colors duration-300">{item.desc}</p>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>




      {/* ─── Leadership / Team ─── */}
      <section ref={teamRef} className="py-20 md:py-28 page-brand-bg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial="hidden" animate={teamVisible ? 'visible' : 'hidden'} variants={staggerContainer(0.08)}
            className="text-center max-w-2xl mx-auto mb-16"
          >
            <motion.p
              variants={staggerItem}
              className="flex items-center justify-center gap-2 text-primary-600 font-bold text-xs uppercase tracking-[0.2em] mb-3"
            >
              <span className="w-8 h-px bg-primary-500" />
              {t('Our Leadership')}
              <span className="w-8 h-px bg-primary-500" />
            </motion.p>
            <motion.h2 variants={staggerItem} className="text-3xl md:text-4xl font-extrabold text-surface-900">
              <BilingualHeading
                english="The People Behind Our Farm"
                urdu="ہمارے فارم کو چلانے والی ٹیم"
                englishHighlight="Our Farm"
                urduHighlight="فارم کو چلانے والی ٹیم"
                highlightClassName="text-transparent bg-clip-text bg-gradient-to-r from-primary-600 to-emerald-600"
              />
            </motion.h2>
          </motion.div>

          <motion.div
            initial="hidden" animate={teamVisible ? 'visible' : 'hidden'} variants={staggerContainer(0.12, 0.2)}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8 max-w-4xl mx-auto"
          >
            {[
              { name: 'Rao Farid Ullah Khan', role: 'Founder & Owner', desc: '25+ years of dairy farming expertise. A visionary leader dedicated to organic farming and community service.', initials: 'RK' },
              { name: 'Farm Management Team', role: 'Operations & Logistics', desc: 'Experienced professionals managing daily operations, health monitoring, and efficient delivery routes.', initials: 'FM' },
              { name: 'Veterinary Care Unit', role: 'Animal Health & Breeding', desc: 'Qualified veterinarians ensuring our cattle receive the best possible healthcare and nutrition.', initials: 'VC' },
            ].map((member) => (
              <motion.div
                key={member.name}
                variants={staggerItem}
                whileHover={{ y: -8 }}
                className="bg-white p-8 rounded-3xl border border-surface-200/60 text-center hover:shadow-[0_20px_40px_rgba(16,185,129,0.12)] hover:border-primary-200 transition-all duration-300 cursor-default group relative overflow-hidden"
              >
                {/* Subtle background glow */}
                <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-primary-50 to-emerald-50 rounded-bl-full -z-10 group-hover:scale-110 transition-transform duration-500" />
                
                <div className="w-24 h-24 rounded-full bg-gradient-to-br from-primary-600 to-emerald-600 flex items-center justify-center mx-auto mb-6 shadow-xl shadow-primary-600/30 group-hover:scale-110 group-hover:-rotate-6 transition-all duration-500 relative z-10 border-4 border-white">
                  <span className="text-2xl text-white font-black tracking-widest">{member.initials}</span>
                </div>
                <h5 className="text-xl font-extrabold text-surface-900 mb-1 group-hover:text-primary-700 transition-colors duration-300">{member.name}</h5>
                <p className="text-primary-600 text-xs font-bold uppercase tracking-widest mb-4 group-hover:text-emerald-500 transition-colors duration-300">{member.role}</p>
                <p className="text-sm text-surface-600 leading-relaxed font-medium group-hover:text-surface-800 transition-colors duration-300">{member.desc}</p>
                {/* Accent line */}
                <div className="absolute bottom-0 left-0 right-0 h-1.5 bg-gradient-to-r from-primary-400 to-emerald-400 transform origin-center scale-x-0 group-hover:scale-x-100 transition-transform duration-500 ease-out" />
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ─── CTA ─── */}
      <section
        ref={ctaRef}
        className="relative py-24 md:py-32 overflow-hidden"
        style={{
          background: 'linear-gradient(135deg, #064e3b 0%, #0f766e 40%, #0f172a 100%)',
        }}
      >
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[600px] bg-primary-500/8 rounded-full blur-[120px]" />
        <div className="absolute bottom-0 right-0 w-80 h-80 bg-emerald-400/5 rounded-full blur-[80px]" />

        <motion.div
          initial="hidden" animate={ctaVisible ? 'visible' : 'hidden'} variants={staggerContainer(0.1)}
          className="max-w-3xl mx-auto px-4 text-center relative z-10"
        >
          <motion.p variants={staggerItem} className="text-emerald-400 font-bold text-xs uppercase tracking-[0.25em] mb-4">
            {ctaContent.eyebrow || 'Ready to Order?'}
          </motion.p>
          <motion.h2 variants={staggerItem} className="text-3xl md:text-5xl font-extrabold text-white mb-6 leading-tight">
            {ctaContent.title || 'Experience the'}{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-300 to-teal-300">
              {ctaContent.highlight || 'Freshness'}
            </span>
          </motion.h2>
          <motion.p variants={staggerItem} className="text-white/60 text-lg leading-relaxed mb-10 max-w-xl mx-auto">
            {ctaContent.description || 'Join hundreds of families who trust Abdullah Dairy Farm for pure, fresh, organic dairy products delivered daily.'}
          </motion.p>
          <motion.div variants={staggerItem} className="flex flex-wrap justify-center gap-4">
            <Link
              to={localizePath('/contact')}
              className="inline-flex items-center gap-2 px-8 py-4 bg-gradient-to-r from-primary-500 to-emerald-500 text-white rounded-full font-semibold shadow-xl shadow-emerald-900/30 hover:shadow-2xl hover:-translate-y-0.5 transition-all no-underline"
            >
              {ctaContent.buttonText || 'Contact Us Today'}
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
              </svg>
            </Link>
            <a
              href={`tel:${ctaContent.phone || '+923059555773'}`}
              className="inline-flex items-center gap-2 px-8 py-4 bg-white/10 backdrop-blur-md text-white rounded-full font-semibold border border-white/20 hover:bg-white/20 transition-all no-underline"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" /></svg>
              {ctaContent.phoneText || '+92 305 9555773'}
            </a>
          </motion.div>
        </motion.div>
      </section>
    </div>
  );
};

export default About;

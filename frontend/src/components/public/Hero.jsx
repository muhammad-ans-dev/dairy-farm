/**
 * Hero — Cinematic fullscreen carousel with Ken Burns parallax zoom,
 * smooth text reveals, progress bar, and all farm images
 */
import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { assetImages, getOptimizedAssetPath } from '../../utils/assetImages';
import { useLanguage } from '../../i18n/LanguageContext';

const SLIDE_DURATION = 6500; // ms per slide

const defaultSlides = [
  {
    image: assetImages.farm1,
    subtitle: 'Welcome to Abdullah Dairy Farm',
    title: 'Pure & Fresh Dairy\nStraight From Our Farm',
    desc: 'Serving the community with premium quality milk, ghee, butter, and more — delivered fresh to your doorstep daily.',
  },
  {
    image: assetImages.carousel1,
    subtitle: 'Quality You Can Trust',
    title: 'Traditional Farming\nModern Standards',
    desc: 'Founded by Rao Farid Ullah Khan — 25+ years of experience in organic dairy farming and livestock management.',
  },
  {
    image: assetImages.feedingTime,
    subtitle: 'Premium Livestock Collection',
    title: 'Healthy Cattle\nHappy Products',
    desc: 'Over 150+ well-maintained buffalo and cattle — raised with nutritious feed and spacious modern shelters.',
  },
  {
    image: assetImages.farm2,
    subtitle: 'From Our Farm to Your Table',
    title: 'Premium Organic\nDairy Products',
    desc: 'Pure milk, desi ghee, fresh cream, cottage cheese, and desi butter — crafted with care for your family.',
  },
  {
    image: assetImages.carousel2,
    subtitle: 'Naturally Raised & Cared For',
    title: 'Ethical & Organic\nDairy Farming',
    desc: 'Our animals receive the best veterinary care, nutritious diets, and comfortable living environments.',
  },
];

/* Slide image transition */
const slideVariants = {
  enter: (dir) => ({
    opacity: 0,
    scale: 1.08,
    x: dir > 0 ? 80 : -80,
  }),
  center: {
    opacity: 1,
    scale: 1,
    x: 0,
    transition: { duration: 0.9, ease: [0.22, 1, 0.36, 1] },
  },
  exit: (dir) => ({
    opacity: 0,
    scale: 1.04,
    x: dir < 0 ? 80 : -80,
    transition: { duration: 0.65, ease: [0.22, 1, 0.36, 1] },
  }),
};

/* Text stagger */
const textContainer = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.12, delayChildren: 0.3 },
  },
  exit: {
    opacity: 0,
    transition: { duration: 0.25 },
  },
};

const textItem = {
  hidden: { opacity: 0, y: 35, filter: 'blur(10px)' },
  visible: {
    opacity: 1,
    y: 0,
    filter: 'blur(0px)',
    transition: { duration: 0.65, ease: [0.22, 1, 0.36, 1] },
  },
};

const Hero = ({ content = {} }) => {
  const { localizePath } = useLanguage();
  const [[page, direction], setPage] = useState([0, 0]);
  const slides = content.heroSlides?.length ? content.heroSlides : defaultSlides;
  const hero = content.hero || {};
  const idx = ((page % slides.length) + slides.length) % slides.length;
  const slide = slides[idx];

  const paginate = useCallback((dir) => {
    setPage(([p]) => [p + dir, dir]);
  }, []);

  /* Auto-play without forcing React to re-render every 50ms. */
  useEffect(() => {
    const timer = setTimeout(() => paginate(1), SLIDE_DURATION);
    return () => clearTimeout(timer);
  }, [paginate]);

  return (
    <section className="relative h-[92vh] md:h-screen overflow-hidden bg-surface-900">
      {/* ── Background Slides with Ken Burns ── */}
      <AnimatePresence initial={false} custom={direction}>
        <motion.div
          key={page}
          custom={direction}
          variants={slideVariants}
          initial="enter"
          animate="center"
          exit="exit"
          className="absolute inset-0"
        >
          {/* Ken Burns zoom effect via CSS animation */}
          <motion.img
            src={getOptimizedAssetPath(slide.image)}
            alt={slide.title}
            decoding="async"
            fetchPriority="high"
            className="w-full h-full object-cover"
            initial={{ scale: 1 }}
            animate={{ scale: 1.08 }}
            transition={{ duration: SLIDE_DURATION / 1000 + 1, ease: 'linear' }}
          />
          {/* Gradient overlay */}
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(135deg, rgba(6,78,59,0.92) 0%, rgba(15,23,42,0.75) 50%, rgba(15,118,110,0.6) 100%)',
            }}
          />
        </motion.div>
      </AnimatePresence>

      {/* ── Floating particles ── */}
      <div className="absolute inset-0 z-[1] pointer-events-none overflow-hidden">
        {[...Array(6)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute rounded-full bg-white/[0.04]"
            style={{
              width: 100 + i * 60,
              height: 100 + i * 60,
              left: `${10 + i * 15}%`,
              top: `${15 + (i % 3) * 25}%`,
            }}
            animate={{
              y: [0, -20 - i * 8, 0],
              x: [0, 10 + i * 4, 0],
              scale: [1, 1.05, 1],
            }}
            transition={{
              duration: 6 + i * 1.5,
              repeat: Infinity,
              ease: 'easeInOut',
              delay: i * 0.5,
            }}
          />
        ))}
      </div>

      {/* ── Content ── */}
      <div className="relative z-10 h-full flex items-center">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
          <AnimatePresence mode="wait">
            <motion.div
              key={`text-${page}`}
              variants={textContainer}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="max-w-2xl"
            >
              {/* Subtitle */}
              <motion.p
                variants={textItem}
                className="text-emerald-300 font-semibold text-sm md:text-base tracking-widest uppercase mb-4 flex items-center gap-3"
              >
                <motion.span
                  className="w-10 h-px bg-emerald-400/60"
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ delay: 0.5, duration: 0.5 }}
                  style={{ originX: 0 }}
                />
                {slide.subtitle}
              </motion.p>

              {/* Title */}
              <motion.h1
                variants={textItem}
                className="text-4xl sm:text-5xl lg:text-6xl xl:text-7xl font-extrabold text-white leading-[1.08] mb-6 whitespace-pre-line"
                style={{ textShadow: '0 4px 40px rgba(0,0,0,0.4)' }}
              >
                {slide.title}
              </motion.h1>

              {/* Description */}
              <motion.p
                variants={textItem}
                className="text-white/80 text-base md:text-lg leading-relaxed mb-8 max-w-xl"
                style={{ textShadow: '0 2px 12px rgba(0,0,0,0.3)' }}
              >
                {slide.desc}
              </motion.p>

              {/* CTAs */}
              <motion.div variants={textItem} className="flex flex-wrap gap-4">
                <Link
                  to={localizePath('/about')}
                  className="group inline-flex items-center gap-2 px-7 py-3.5 bg-gradient-to-r from-primary-500 to-emerald-500 text-white rounded-full font-semibold text-sm shadow-xl shadow-emerald-900/30 hover:shadow-2xl hover:from-primary-600 hover:to-emerald-600 transition-all no-underline"
                >
                  {hero.primaryButtonText || 'Explore More'}
                  <svg className="w-4 h-4 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" /></svg>
                </Link>
                <Link
                  to={localizePath('/contact')}
                  className="group inline-flex items-center gap-2 px-7 py-3.5 bg-white/10 backdrop-blur-md text-white rounded-full font-semibold text-sm border border-white/25 hover:bg-white/20 transition-all no-underline"
                >
                  <svg className="w-4 h-4 group-hover:rotate-12 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" /></svg>
                  {hero.secondaryButtonText || 'Contact Us'}
                </Link>
              </motion.div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* ── Progress Bar ── */}
      <div className="absolute bottom-20 left-1/2 -translate-x-1/2 z-20 flex items-center gap-3">
        {slides.map((_, i) => (
          <button
            key={i}
            onClick={() => setPage([i, i > idx ? 1 : -1])}
            className="relative h-1 rounded-full cursor-pointer border-none overflow-hidden transition-all"
            style={{
              width: i === idx ? 48 : 20,
              backgroundColor: i === idx ? 'rgba(255,255,255,0.2)' : 'rgba(255,255,255,0.25)',
            }}
            aria-label={`Go to slide ${i + 1}`}
          >
            {i === idx && (
              <motion.div
                key={`progress-${page}`}
                className="absolute inset-y-0 left-0 bg-gradient-to-r from-primary-400 to-emerald-400 rounded-full"
                initial={{ width: '0%' }}
                animate={{ width: '100%' }}
                transition={{ duration: SLIDE_DURATION / 1000, ease: 'linear' }}
              />
            )}
            {i !== idx && (
              <div className="absolute inset-0 bg-white/30 rounded-full" />
            )}
          </button>
        ))}
      </div>

      {/* ── Slide Counter ── */}
      <div className="absolute bottom-8 right-8 z-20 text-white/40 text-xs font-mono tracking-wider">
        <span className="text-white font-bold text-sm">{String(idx + 1).padStart(2, '0')}</span>
        <span className="mx-1">/</span>
        <span>{String(slides.length).padStart(2, '0')}</span>
      </div>

      {/* ── Nav Arrows ── */}
      <button
        onClick={() => paginate(-1)}
        className="absolute left-4 md:left-8 top-1/2 -translate-y-1/2 z-20 w-12 h-12 rounded-full bg-white/[0.07] backdrop-blur-xl text-white border border-white/15 flex items-center justify-center cursor-pointer hover:bg-white/20 hover:scale-110 transition-all"
        aria-label="Previous slide"
      >
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
      </button>
      <button
        onClick={() => paginate(1)}
        className="absolute right-4 md:right-8 top-1/2 -translate-y-1/2 z-20 w-12 h-12 rounded-full bg-white/[0.07] backdrop-blur-xl text-white border border-white/15 flex items-center justify-center cursor-pointer hover:bg-white/20 hover:scale-110 transition-all"
        aria-label="Next slide"
      >
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
      </button>

      {/* ── Bottom Fade ── */}
      <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-[#f0fdf4] to-transparent z-10 pointer-events-none" />

      {/* ── Scroll Indicator ── */}
      <motion.div
        className="absolute bottom-6 left-1/2 -translate-x-1/2 z-20"
        animate={{ y: [0, 8, 0] }}
        transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
      >
        <div className="w-5 h-8 rounded-full border-2 border-white/30 flex justify-center pt-1.5">
          <motion.div
            className="w-1 h-2 bg-white/60 rounded-full"
            animate={{ y: [0, 8, 0], opacity: [1, 0.3, 1] }}
            transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
          />
        </div>
      </motion.div>
    </section>
  );
};

export default Hero;

/**
 * Home — Premium landing page with rich animations, parallax, counter-up,
 * gallery, and all farm images. Matches emerald dashboard theme.
 */
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { motion, useScroll, useTransform, AnimatePresence } from 'framer-motion';
import { toast } from 'react-toastify';
import Hero from '../../components/public/Hero';
import AboutSection from '../../components/public/AboutSection';
import Services from '../../components/public/Services';
import orderService from '../../services/orderService';
import feedbackService from '../../services/feedbackService';
import websiteContentService from '../../services/websiteContentService';
import { useLanguage } from '../../i18n/LanguageContext';
import { useCart } from '../../context/CartContext';
import ProductCard from '../../components/public/ProductCard';
import {
  staggerContainer, staggerItem, slideInLeft,
  slideInRight, scaleReveal, clipReveal, counterReveal,
} from '../../motion/publicMotion';
import { assetImages } from '../../utils/assetImages';
import BilingualHeading from '../../components/i18n/BilingualHeading';

/* ── Scroll-triggered hook ── */
const useInView = (threshold = 0.12) => {
  const ref = useRef(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const obs = new IntersectionObserver(
      ([e]) => { if (e.isIntersecting) setInView(true); },
      { threshold }
    );
    if (ref.current) obs.observe(ref.current);
    return () => obs.disconnect();
  }, [threshold]);
  return [ref, inView];
};

/* ── Eased Counter Hook (ease-out curve) ── */
const useCountUp = (end, active, duration = 2500) => {
  const [val, setVal] = useState(0);
  useEffect(() => {
    if (!active) return;
    const startTime = performance.now();
    const animate = (now) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      // Ease out cubic: 1 - (1 - t)^3
      const eased = 1 - Math.pow(1 - progress, 3);
      setVal(Math.round(eased * end));
      if (progress < 1) requestAnimationFrame(animate);
    };
    requestAnimationFrame(animate);
  }, [active, end, duration]);
  return val;
};



/* ── Stats Data ── */
const stats = [
  { 
    value: 25, suffix: '+', label: 'Years Experience', 
    icon: (
      <svg className="w-10 h-10 mx-auto text-emerald-400 group-hover:text-white transition-colors duration-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ) 
  },
  { 
    value: 500, suffix: '+', label: 'Happy Families', 
    icon: (
      <svg className="w-10 h-10 mx-auto text-emerald-400 group-hover:text-white transition-colors duration-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M14.828 14.828a4 4 0 01-5.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ) 
  },
  { 
    value: 150, suffix: '+', label: 'Healthy Cattle', 
    icon: (
      <svg className="w-10 h-10 mx-auto text-emerald-400 group-hover:text-white transition-colors duration-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M14 10l-2 1m4 0l2-1m-3 2l1 5h-4l1-5m-5 3v4m6-4v4" />
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M5 13a4 4 0 118 0 4 4 0 01-8 0z" />
      </svg>
    ) 
  },
  { 
    value: 5, suffix: '', label: 'Product Lines', 
    icon: (
      <svg className="w-10 h-10 mx-auto text-emerald-400 group-hover:text-white transition-colors duration-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 7l-8-4-8 4v10l8 4 8-4V7zM12 22V11m0 0L4 7m8 4l8-4" />
      </svg>
    ) 
  },
];

/* ── Gallery Data ── */
const gallery = [
  { img: assetImages.farm1, caption: 'Farm Overview' },
  { img: assetImages.feedingTime, caption: 'Feeding Time' },
  { img: assetImages.carousel1, caption: 'Healthy Cattle' },
  { img: assetImages.farm2, caption: 'Daily Routine' },
  { img: assetImages.livestockCare, caption: 'Livestock Care' },
  { img: assetImages.carousel2, caption: 'Premium Breeds' },
];

/* ── Testimonials Section ── */
const StarIcon = ({ filled }) => (
  <svg className={`w-4 h-4 ${filled ? 'text-amber-400' : 'text-surface-200'}`} fill="currentColor" viewBox="0 0 20 20">
    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
  </svg>
);

const TESTIMONIAL_LIMIT = 6;

const TestimonialsSection = () => {
  const { t, localizeProduct } = useLanguage();
  const [reviews, setReviews] = useState([]);
  const [ref, visible] = useInView(0.05);
  const hasLoaded = useRef(false);

  useEffect(() => {
    if (!visible || hasLoaded.current) return;
    hasLoaded.current = true;
    feedbackService.getPublic()
      .then(data => {
        const valid = data
          .filter(r => r.user?.name && r.comment && r.verifiedPurchase && r.isPublic !== false)
          .slice(0, TESTIMONIAL_LIMIT);
        setReviews(valid);
      })
      .catch(() => setReviews([]));
  }, [visible]);

  return (
    <section ref={ref} className="py-24 md:py-32">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial="hidden" animate={visible ? 'visible' : 'hidden'} variants={staggerContainer(0.08)}
          className="text-center max-w-2xl mx-auto mb-16"
        >
          <motion.p variants={staggerItem}
            className="flex items-center justify-center gap-2 text-primary-600 font-bold text-xs uppercase tracking-[0.2em] mb-3">
            <span className="w-8 h-px bg-primary-500" /> {t('Customer Love')} <span className="w-8 h-px bg-primary-500" />
          </motion.p>
          <motion.h2 variants={staggerItem} className="text-3xl md:text-4xl font-extrabold text-surface-900 mb-4">
            <BilingualHeading
              english="What Our Customers Say"
              urdu="ہمارے صارفین کیا کہتے ہیں"
              englishHighlight="Say"
              urduHighlight="کیا کہتے ہیں"
              highlightClassName="text-transparent bg-clip-text bg-gradient-to-r from-primary-600 to-emerald-600"
            />
          </motion.h2>
          <motion.p variants={staggerItem} className="text-surface-500 leading-relaxed">
            {t('Real reviews from families who trust Abdullah Dairy Farm for their daily dairy needs.')}
          </motion.p>
        </motion.div>

        <motion.div
          initial="hidden" animate={visible ? 'visible' : 'hidden'} variants={staggerContainer(0.1, 0.15)}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
        >
          {reviews.length === 0 ? (
            <motion.div
              variants={staggerItem}
              className="md:col-span-2 lg:col-span-3 bg-white rounded-2xl p-8 border border-surface-200/60 text-center shadow-sm"
            >
              <p className="text-sm font-semibold text-surface-700">{t('Verified testimonials will appear here soon.')}</p>
              <p className="text-xs text-surface-400 mt-2">
                {t('Only public reviews from delivered customer orders are shown on this page.')}
              </p>
            </motion.div>
          ) : (
            reviews.map((r) => (
              <motion.div key={r._id} variants={staggerItem}
                whileHover={{ y: -6 }}
                className="bg-white rounded-2xl p-6 border border-surface-200/60 hover:shadow-[0_16px_40px_rgba(16,185,129,0.12)] hover:border-primary-200/50 transition-all duration-500 relative overflow-hidden group">
                <span className="absolute top-3 right-4 text-5xl text-primary-100/60 font-serif leading-none select-none">"</span>
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary-500 to-emerald-600 flex items-center justify-center text-white font-bold text-sm shadow-md">
                    {r.user?.name?.charAt(0)?.toUpperCase()}
                  </div>
                  <div>
                    <p className="text-sm font-bold text-surface-800">{r.user?.name}</p>
                    <div className="flex gap-0.5 mt-0.5">
                      {[1,2,3,4,5].map(s => <StarIcon key={s} filled={s <= r.rating} />)}
                    </div>
                  </div>
                </div>
                <p className="text-sm text-surface-600 leading-relaxed line-clamp-4 relative z-10">"{r.comment}"</p>
                <div className="mt-3 pt-3 border-t border-surface-100 flex items-center justify-between gap-3">
                  {r.product?.name ? (
                    <p className="text-xs text-primary-600 font-semibold">
                      {t('Reviewed')}: {localizeProduct(r.product).name}
                    </p>
                  ) : <span />}
                  <span className="text-[10px] uppercase tracking-wide text-emerald-700 bg-emerald-50 border border-emerald-100 rounded-full px-2 py-1 font-bold">
                    {t('Verified')}
                  </span>
                </div>
              </motion.div>
            ))
          )}
        </motion.div>
      </div>
    </section>
  );
};

const Home = () => {
  const { language, localizePath, localizeProduct, t } = useLanguage();
  const [statsRef, statsVisible] = useInView(0.15);
  const [prodRef, prodVisible] = useInView(0.08);
  const [ctaRef, ctaVisible] = useInView(0.15);
  const [whyRef, whyVisible] = useInView(0.1);
  const [galleryRef, galleryVisible] = useInView(0.08);

  const { addItem, getItemCount } = useCart();
  const [dbProducts, setDbProducts] = useState([]);
  const [websiteContent, setWebsiteContent] = useState(null);
  const homeContent = websiteContent?.content || {};
  const homeCta = homeContent.cta || {};

  /* Fetch real products from DB */
  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const data = await orderService.getPublicProducts();
        const real = data.filter(
          (p) => !['test', 'dummy', 'sample'].some((w) => p.name?.toLowerCase().includes(w))
        );
        setDbProducts(real);
      } catch {
        /* silently fail — static fallback content still renders */
      }
    };
    fetchProducts();
  }, []);

  useEffect(() => {
    websiteContentService.getPublicPage('home', language)
      .then(setWebsiteContent)
      .catch(() => {});
  }, [language]);

  const handleAddToCart = (product) => {
    addItem(product);
    toast.success(`${localizeProduct(product).name} ${t('Added to Cart')}`, { autoClose: 1200 });
  };

  const cartCount = getItemCount();

  /* Parallax for banner */
  const parallaxRef = useRef(null);
  const { scrollYProgress } = useScroll({ target: parallaxRef, offset: ['start end', 'end start'] });
  const parallaxY = useTransform(scrollYProgress, [0, 1], ['-15%', '15%']);

  /* Gallery lightbox */
  const [lightbox, setLightbox] = useState(null);

  return (
    <div>
      {/* ─── Hero ─── */}
      <Hero content={homeContent} />

      {/* ─── About ─── */}
      <AboutSection content={homeContent.aboutSection} />

      {/* ─── Stats with Counter-Up ─── */}
      <section
        ref={statsRef}
        className="relative py-24 overflow-hidden"
        style={{
          background: 'linear-gradient(135deg, #064e3b 0%, #0f766e 40%, #0f172a 100%)',
        }}
      >
        {/* Animated decorative elements */}
        <motion.div
          className="absolute top-0 right-0 w-80 h-80 bg-primary-500/10 rounded-full"
          animate={{ scale: [1, 1.2, 1], x: [0, 20, 0], y: [0, -10, 0] }}
          transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
          style={{ filter: 'blur(60px)' }}
        />
        <motion.div
          className="absolute bottom-0 left-0 w-96 h-96 bg-emerald-600/10 rounded-full"
          animate={{ scale: [1, 1.15, 1], x: [0, -15, 0] }}
          transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut' }}
          style={{ filter: 'blur(80px)' }}
        />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          {/* Section header */}
          <motion.div
            initial="hidden"
            animate={statsVisible ? 'visible' : 'hidden'}
            variants={staggerContainer(0.1)}
            className="text-center mb-14"
          >
            <motion.p
              variants={staggerItem}
              className="text-emerald-400 font-bold text-xs uppercase tracking-[0.25em] mb-3"
            >
              {t('Our Farm in Numbers')}
            </motion.p>
            <motion.h2
              variants={staggerItem}
              className="text-3xl md:text-4xl font-extrabold text-white"
            >
              <BilingualHeading
                english="Trusted by Hundreds of Families"
                urdu="سینکڑوں خاندانوں کا اعتماد"
                englishHighlight="Hundreds of Families"
                urduHighlight="خاندانوں کا اعتماد"
                highlightClassName="text-transparent bg-clip-text bg-gradient-to-r from-emerald-300 to-teal-300"
              />
            </motion.h2>
          </motion.div>

          <motion.div
            initial="hidden"
            animate={statsVisible ? 'visible' : 'hidden'}
            variants={staggerContainer(0.15)}
            className="grid grid-cols-2 md:grid-cols-4 gap-6 md:gap-8"
          >
            {stats.map((stat) => (
              <motion.div
                key={stat.label}
                variants={counterReveal}
                whileHover={{ scale: 1.05, y: -6 }}
                className="text-center p-8 rounded-2xl bg-white/[0.06] backdrop-blur-md border border-white/10 hover:bg-white/[0.1] hover:border-emerald-400/50 hover:shadow-[0_0_40px_rgba(16,185,129,0.3)] transition-all duration-300 cursor-default group"
              >
                <motion.span
                  className="text-5xl mb-4 block filter drop-shadow-lg group-hover:scale-110 transition-transform duration-300"
                  animate={statsVisible ? { rotate: [0, -10, 10, 0], scale: [1, 1.2, 1] } : {}}
                  transition={{ delay: 0.5, duration: 0.6 }}
                >
                  {stat.icon}
                </motion.span>
                <StatValue end={stat.value} suffix={stat.suffix} active={statsVisible} />
                <p className="text-emerald-300 text-sm font-bold mt-2 group-hover:text-white transition-colors">{t(stat.label)}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ─── Services ─── */}
      <Services content={homeContent.services} />

      {/* ─── Parallax Banner ─── */}
      <section ref={parallaxRef} className="relative h-[50vh] md:h-[60vh] overflow-hidden">
        <motion.div className="absolute inset-0" style={{ y: parallaxY }}>
          <img
            src={assetImages.feedingTime}
            alt="Farm panorama"
            loading="lazy"
            decoding="async"
            className="w-full h-[130%] object-cover"
          />
        </motion.div>
        <div
          className="absolute inset-0"
          style={{
            background: 'linear-gradient(135deg, rgba(6,78,59,0.85) 0%, rgba(15,23,42,0.7) 100%)',
          }}
        />
        <div className="relative z-10 h-full flex items-center justify-center text-center px-4">
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.4 }}
            transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          >
            <p className="text-emerald-400 font-bold text-xs uppercase tracking-[0.25em] mb-3">
              {t('Quality Promise')}
            </p>
            <h2
              className="text-3xl md:text-5xl lg:text-6xl font-extrabold text-white mb-4 leading-tight"
              style={{ textShadow: '0 4px 40px rgba(0,0,0,0.3)' }}
            >
              {t('100% Organic & Natural')}
            </h2>
            <p className="text-white/70 text-lg max-w-xl mx-auto mb-6">
              {t('No preservatives, no hormones, no chemicals. Just pure dairy — the way nature intended.')}
            </p>
            <Link
              to={localizePath('/about')}
              className="inline-flex items-center gap-2 px-8 py-4 bg-gradient-to-r from-primary-500 to-emerald-500 text-white rounded-full font-semibold shadow-xl shadow-emerald-900/30 hover:shadow-2xl transition-all no-underline"
            >
              {t('Learn Our Story →')}
            </Link>
          </motion.div>
        </div>
      </section>

      {/* ─── Products ─── */}
      <section id="products" ref={prodRef} className="py-24 md:py-32 page-brand-bg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Header */}
          <motion.div
            initial="hidden"
            animate={prodVisible ? 'visible' : 'hidden'}
            variants={staggerContainer(0.08)}
            className="text-center max-w-2xl mx-auto mb-16"
          >
            <motion.p
              variants={staggerItem}
              className="flex items-center justify-center gap-2 text-primary-600 font-bold text-xs uppercase tracking-[0.2em] mb-3"
            >
              <span className="w-8 h-px bg-primary-500" />
              {t('Our Products')}
              <span className="w-8 h-px bg-primary-500" />
            </motion.p>
            <motion.h2
              variants={staggerItem}
              className="text-3xl md:text-4xl font-extrabold text-surface-900 mb-4"
            >
              <BilingualHeading
                english="Fresh Dairy Products"
                urdu="تازہ ڈیری مصنوعات"
                englishHighlight="Products"
                urduHighlight="مصنوعات"
                highlightClassName="text-transparent bg-clip-text bg-gradient-to-r from-primary-600 to-emerald-600"
              />
            </motion.h2>
            <motion.p
              variants={staggerItem}
              className="text-surface-500 leading-relaxed"
            >
              {t('All our products are 100% organic, made from fresh milk with traditional methods and delivered to your doorstep daily.')}
            </motion.p>
          </motion.div>

          {/* Cart Badge (floating) */}
          {cartCount > 0 && (
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex justify-center mb-8"
            >
              <Link
                to={localizePath('/shop/cart')}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-primary-600 to-emerald-600 text-white rounded-full font-bold text-sm shadow-lg shadow-primary-500/25 hover:shadow-xl transition-all no-underline"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 00-3 3h15.75m-12.75-3h11.218c1.121 0 2.002-.881 1.745-1.97l-1.654-7.001A1.125 1.125 0 0016.97 4.5H6.606" /></svg>
                {t('View Cart')} ({cartCount})
              </Link>
            </motion.div>
          )}

          {/* Product Grid — real DB products */}
          <motion.div
            initial="hidden"
            animate={prodVisible ? 'visible' : 'hidden'}
            variants={staggerContainer(0.12, 0.15)}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
          >
            {dbProducts.map((p) => (
              <ProductCard key={p._id} product={p} onAdd={handleAddToCart} />
            ))}
          </motion.div>
        </div>
      </section>

      {/* ─── Customer Testimonials ─── */}
      <TestimonialsSection />

      {/* ─── Gallery ─── */}
      <section ref={galleryRef} className="py-24 md:py-32">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial="hidden"
            animate={galleryVisible ? 'visible' : 'hidden'}
            variants={staggerContainer(0.08)}
            className="text-center max-w-2xl mx-auto mb-16"
          >
            <motion.p
              variants={staggerItem}
              className="flex items-center justify-center gap-2 text-primary-600 font-bold text-xs uppercase tracking-[0.2em] mb-3"
            >
              <span className="w-8 h-px bg-primary-500" />
              {t('Photo Gallery')}
              <span className="w-8 h-px bg-primary-500" />
            </motion.p>
            <motion.h2
              variants={staggerItem}
              className="text-3xl md:text-4xl font-extrabold text-surface-900 mb-4"
            >
              <BilingualHeading
                english="Life at Our Farm"
                urdu="ہمارے فارم کی روزمرہ زندگی"
                englishHighlight="Our Farm"
                urduHighlight="فارم کی روزمرہ زندگی"
                highlightClassName="text-transparent bg-clip-text bg-gradient-to-r from-primary-600 to-emerald-600"
              />
            </motion.h2>
            <motion.p
              variants={staggerItem}
              className="text-surface-500 leading-relaxed"
            >
              {t('A glimpse into our daily operations, healthy livestock, and the beautiful landscape of Chak Bedi.')}
            </motion.p>
          </motion.div>

          <motion.div
            initial="hidden"
            animate={galleryVisible ? 'visible' : 'hidden'}
            variants={staggerContainer(0.1, 0.15)}
            className="grid grid-cols-2 md:grid-cols-3 gap-4"
          >
            {gallery.map((item, i) => (
              <motion.div
                key={item.caption}
                variants={i % 2 === 0 ? scaleReveal : clipReveal}
                whileHover={{ scale: 1.03, zIndex: 10 }}
                className={`relative overflow-hidden rounded-2xl cursor-pointer shadow-md hover:shadow-[0_20px_40px_rgba(16,185,129,0.35)] hover:ring-2 hover:ring-primary-500/60 transition-all duration-300 group ${
                  i === 0 || i === 5 ? 'row-span-2 h-[400px] md:h-auto' : 'h-[200px] md:h-[250px]'
                }`}
                onClick={() => setLightbox(item.img)}
              >
                <img
                  src={item.img}
                  alt={t(item.caption)}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover group-hover:scale-125 group-hover:rotate-1 transition-transform duration-700"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-0 group-hover:opacity-90 transition-opacity duration-300" />
                <div className="absolute bottom-0 left-0 right-0 p-5 translate-y-4 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-300">
                  <p className="text-white font-bold text-base tracking-wide text-center">{t(item.caption)}</p>
                </div>
              </motion.div>
            ))}
          </motion.div>
        </div>

        {/* Lightbox */}
        {typeof document !== 'undefined' && createPortal(
          <AnimatePresence>
            {lightbox && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-[9999] bg-black/90 backdrop-blur-xl flex items-center justify-center p-4 cursor-pointer"
                onClick={() => setLightbox(null)}
              >
                <motion.img
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.8, opacity: 0 }}
                  transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                  src={lightbox}
                  alt="Gallery"
                  decoding="async"
                  className="max-w-[90vw] max-h-[85vh] object-contain rounded-2xl shadow-2xl"
                  onClick={(e) => e.stopPropagation()}
                />
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setLightbox(null);
                  }}
                  className="absolute top-6 right-6 z-[10000] w-12 h-12 rounded-full bg-surface-900/40 backdrop-blur-md border border-white/30 text-white flex items-center justify-center cursor-pointer hover:bg-surface-800/60 hover:scale-105 transition-all"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
      </section>

      {/* ─── Why Choose Us ─── */}
      <section ref={whyRef} className="py-24 md:py-32 page-brand-bg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
            <motion.div
              initial="hidden"
              animate={whyVisible ? 'visible' : 'hidden'}
              variants={staggerContainer(0.1)}
            >
              <motion.p
                variants={slideInLeft}
                className="flex items-center gap-2 text-primary-600 font-bold text-xs uppercase tracking-[0.2em] mb-3"
              >
                <span className="w-8 h-px bg-primary-500" />
                {t('Why Choose Us')}
              </motion.p>
              <motion.h2
                variants={slideInLeft}
                className="text-3xl md:text-4xl font-extrabold text-surface-900 mb-5 leading-tight"
              >
                <BilingualHeading
                  english="Pakistan's Trusted Dairy Farm"
                  urdu="پاکستان کا قابلِ اعتماد ڈیری فارم"
                  englishHighlight="Dairy Farm"
                  urduHighlight="قابلِ اعتماد ڈیری فارم"
                  highlightClassName="text-transparent bg-clip-text bg-gradient-to-r from-primary-600 to-emerald-600"
                />
              </motion.h2>
              <motion.p
                variants={slideInLeft}
                className="text-surface-600 leading-relaxed mb-8"
              >
                {t('Abdullah Dairy Farm combines 25+ years of traditional farming expertise with modern standards to deliver the purest dairy products.')}
              </motion.p>

              {[
                { title: 'Organic & Natural', desc: 'No preservatives, hormones, or artificial additives — just pure organic dairy.', icon: '🌿' },
                { title: 'Farm to Doorstep', desc: 'Daily fresh delivery across Pakpattan and neighboring areas.', icon: '🚚' },
                { title: 'Ethical Farming', desc: 'Our animals are treated with care, fed nutritious diets, and given spacious shelters.', icon: '💚' },
              ].map((item) => (
                <motion.div
                  key={item.title}
                  variants={staggerItem}
                  whileHover={{ x: 6 }}
                  className="flex gap-4 mb-6 cursor-default"
                >
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary-600 to-emerald-600 flex items-center justify-center flex-shrink-0 shadow-lg shadow-primary-600/20 text-xl">
                    {item.icon}
                  </div>
                  <div>
                    <h5 className="text-base font-bold text-surface-800 mb-1">{t(item.title)}</h5>
                    <p className="text-sm text-surface-500 leading-relaxed">{t(item.desc)}</p>
                  </div>
                </motion.div>
              ))}

              <motion.div variants={staggerItem}>
                <Link
                  to={localizePath('/about')}
                  className="group inline-flex items-center gap-2 px-6 py-3 mt-2 bg-gradient-to-r from-primary-600 to-emerald-600 text-white rounded-full font-semibold text-sm shadow-lg shadow-primary-600/25 hover:shadow-xl transition-all no-underline"
                >
                  {t('Learn More')}
                  <svg className="w-4 h-4 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" /></svg>
                </Link>
              </motion.div>
            </motion.div>

            {/* Right — Masonry Images */}
            <motion.div
              initial="hidden"
              animate={whyVisible ? 'visible' : 'hidden'}
              variants={staggerContainer(0.15, 0.2)}
              className="grid grid-cols-2 gap-4"
            >
              <motion.div variants={scaleReveal} className="space-y-4">
                <div className="rounded-2xl overflow-hidden shadow-xl shadow-surface-900/10 group">
                  <img src={assetImages.farm1} alt="Farm" loading="lazy" decoding="async" className="w-full h-56 object-cover group-hover:scale-110 transition-transform duration-700" />
                </div>
                <div className="rounded-2xl overflow-hidden shadow-xl shadow-surface-900/10 group">
                  <img src={assetImages.milk} alt="Milk" loading="lazy" decoding="async" className="w-full h-40 object-cover group-hover:scale-110 transition-transform duration-700" />
                </div>
              </motion.div>
              <motion.div variants={slideInRight} className="space-y-4 pt-8">
                <div className="rounded-2xl overflow-hidden shadow-xl shadow-surface-900/10 group">
                  <img src={assetImages.ghee} alt="Ghee" loading="lazy" decoding="async" className="w-full h-40 object-cover group-hover:scale-110 transition-transform duration-700" />
                </div>
                <div className="rounded-2xl overflow-hidden shadow-xl shadow-surface-900/10 group">
                  <img src={assetImages.farm2} alt="Cattle" loading="lazy" decoding="async" className="w-full h-56 object-cover group-hover:scale-110 transition-transform duration-700" />
                </div>
              </motion.div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ─── CTA ─── */}
      <section
        ref={ctaRef}
        className="relative py-28 overflow-hidden"
        style={{
          background: 'linear-gradient(135deg, #064e3b 0%, #0f766e 40%, #0f172a 100%)',
        }}
      >
        <div
          className="absolute inset-0 opacity-[0.03] pointer-events-none"
          style={{
            backgroundImage:
              "url(\"data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E\")",
          }}
        />
        <motion.div
          className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[600px] bg-primary-500/10 rounded-full"
          animate={{ scale: [1, 1.1, 1] }}
          transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
          style={{ filter: 'blur(100px)' }}
        />

        <motion.div
          initial="hidden"
          animate={ctaVisible ? 'visible' : 'hidden'}
          variants={staggerContainer(0.1)}
          className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10"
        >
          <motion.p
            variants={staggerItem}
            className="text-emerald-400 font-bold text-xs uppercase tracking-[0.25em] mb-4"
          >
            {homeCta.eyebrow || 'Get In Touch'}
          </motion.p>
          <motion.h2
            variants={staggerItem}
            className="text-3xl md:text-5xl font-extrabold text-white mb-6 leading-tight"
          >
            {homeCta.title || 'Want Fresh Dairy Products'}
            <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-300 to-teal-300">
              {homeCta.highlight || 'Delivered Daily?'}
            </span>
          </motion.h2>
          <motion.p
            variants={staggerItem}
            className="text-white/70 text-lg leading-relaxed mb-10 max-w-xl mx-auto"
          >
            {homeCta.description || 'Contact us today to place your order or learn more about our products. We deliver across Pakpattan and surrounding areas.'}
          </motion.p>
          <motion.div variants={staggerItem} className="flex flex-wrap justify-center gap-4">
            <Link
              to={localizePath('/contact')}
              className="group inline-flex items-center gap-2 px-8 py-4 bg-gradient-to-r from-primary-500 to-emerald-500 text-white rounded-full font-semibold shadow-xl shadow-emerald-900/30 hover:shadow-2xl hover:from-primary-600 hover:to-emerald-600 transition-all no-underline"
            >
              <svg className="w-5 h-5 group-hover:rotate-12 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" /></svg>
              {homeCta.primaryButtonText || 'Contact Us'}
            </Link>
            <a
              href={`tel:${homeCta.phone || '+923059555773'}`}
              className="inline-flex items-center gap-2 px-8 py-4 bg-white/10 backdrop-blur-md text-white rounded-full font-semibold border border-white/20 hover:bg-white/20 transition-all no-underline"
            >
              {homeCta.phoneText || 'Call: +92 305 9555773'}
            </a>
          </motion.div>
        </motion.div>
      </section>
    </div>
  );
};

/* ── StatValue Component with eased counter-up ── */
const StatValue = ({ end, suffix, active }) => {
  const val = useCountUp(end, active);
  return (
    <motion.h3
      className="text-4xl md:text-5xl font-extrabold text-white tabular-nums"
      initial={{ scale: 0.5, opacity: 0 }}
      animate={active ? { scale: 1, opacity: 1 } : {}}
      transition={{ type: 'spring', stiffness: 200, damping: 20 }}
    >
      {val.toLocaleString()}{suffix}
    </motion.h3>
  );
};

export default Home;

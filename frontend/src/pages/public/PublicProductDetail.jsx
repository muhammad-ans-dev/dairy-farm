/**
 * PublicProductDetail — Premium product detail with tabs (Details/Reviews/FAQs),
 * breadcrumbs, image zoom, trust strip, and related products
 */
import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'react-toastify';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import StarRating from '../../components/ui/StarRating';
import { useCart } from '../../context/CartContext';
import { useFavorites } from '../../context/FavoritesContext';
import { useAuth } from '../../hooks/useAuth';
import { useLanguage } from '../../i18n/LanguageContext';
import orderService from '../../services/orderService';
import feedbackService from '../../services/feedbackService';
import { formatCurrency } from '../../utils/helpers';
import { getDeliveryEstimate } from '../../utils/deliveryEstimates';
import { getProductImage, getCategoryEmoji } from '../../utils/productImages';

const Ic = ({ d, c = 'w-5 h-5' }) => (
  <svg className={c} fill="none" stroke="currentColor" strokeWidth={1.7} viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" d={d} />
  </svg>
);
const CartIc = (p) => <Ic {...p} d="M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 00-3 3h15.75m-12.75-3h11.218c1.121 0 2.002-.881 1.745-1.97l-1.654-7.001A1.125 1.125 0 0016.97 4.5H6.606" />;
const MinusIc = (p) => <Ic {...p} d="M19.5 12h-15" />;
const PlusIc = (p) => <Ic {...p} d="M12 4.5v15m7.5-7.5h-15" />;
const ChevIc = (p) => <Ic {...p} d="M19.5 8.25l-7.5 7.5-7.5-7.5" />;
const HeartIc = ({ active, c = 'w-5 h-5' }) => (
  <svg className={c} fill={active ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733C11.285 4.876 9.623 3.75 7.688 3.75 5.098 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z" />
  </svg>
);

const FEATURES = [
  { icon: '✅', text: 'Lab Tested & Quality Checked' },
  { icon: '🌿', text: '100% Natural, No Preservatives' },
  { icon: '🛡️', text: 'Ethically Raised Cattle' },
];

const TRUST = [
  { icon: '🚚', title: 'Free Delivery', desc: 'All orders' },
  { icon: '🔒', title: 'Secure Checkout', desc: 'Safe payments' },
  { icon: '🌿', title: '100% Natural', desc: 'No chemicals' },
  { icon: '↩️', title: 'Easy Returns', desc: '24hr policy' },
];

const getWarnings = (cat) => {
  const c = cat?.toLowerCase() || '';
  if (c === 'milk') return [
    { t: 'w', text: 'Keep refrigerated at 4°C or below. Consume within 2–3 days.' },
    { t: 'i', text: 'Shake well before use. Not suitable for lactose intolerance.' },
  ];
  if (c === 'ghee') return [
    { t: 'i', text: 'Store in cool, dry place. Shelf life: 6 months.' },
    { t: 'i', text: 'Use clean, dry spoon to avoid moisture contamination.' },
  ];
  if (c === 'cheese') return [
    { t: 'w', text: 'Keep refrigerated. Consume within 5 days of opening.' },
    { t: 'i', text: 'Made from pasteurized milk. Contains milk allergens.' },
  ];
  if (c === 'butter') return [
    { t: 'w', text: 'Keep refrigerated at 4°C. Consume within 2 weeks.' },
    { t: 'i', text: 'Made from pure cream. Contains milk allergens.' },
  ];
  if (c === 'yogurt') return [
    { t: 'w', text: 'Keep refrigerated. Best consumed within 5 days.' },
    { t: 'i', text: 'Contains live cultures.' },
  ];
  return [{ t: 'i', text: 'Store as per label instructions.' }];
};

const getDesc = (cat) => {
  const d = {
    milk: 'Farm-fresh, pure and unprocessed milk sourced directly from our own healthy, ethically-raised cattle. Rich in calcium, protein, and essential vitamins — delivered fresh to your doorstep every day.',
    ghee: 'Traditional desi ghee made from pure butter using the slow-cook bilona method. Rich aroma, golden color, and packed with healthy fats.',
    cheese: 'Soft, fresh cottage cheese (paneer) made from pasteurized whole milk. High in protein and calcium — ideal for curries, salads, and snacks.',
    butter: 'Creamy, farm-fresh butter made from pure cream. Rich and flavorful — perfect for spreading, cooking, and baking.',
    yogurt: 'Thick, creamy yogurt made from fresh whole milk with live active cultures. A natural probiotic — great for digestion.',
  };
  return d[cat?.toLowerCase()] || 'Premium quality dairy product from Abdullah Dairy Farm.';
};

const getFaqs = (cat) => {
  const c = cat?.toLowerCase() || '';
  const common = [
    { q: 'Is this product organic?', a: 'Our products are 100% natural with no preservatives or chemicals. Our cattle are ethically raised on natural feed.' },
    { q: 'Do you offer free delivery?', a: 'Yes! We offer completely free delivery on all orders across the city.' },
    { q: 'What if I receive a damaged product?', a: 'Contact us within 24 hours with a photo and we\'ll arrange a replacement or full refund immediately.' },
  ];
  if (c === 'milk') return [
    { q: 'How fresh is the milk?', a: 'Our milk is delivered within hours of milking — same-day fresh, every single day.' },
    { q: 'Is the milk pasteurized?', a: 'We offer both raw and pasteurized options. Check the product label for details.' },
    ...common,
  ];
  if (c === 'ghee') return [
    { q: 'How is the ghee prepared?', a: 'We use the traditional bilona method — slow-cooking pure butter to produce rich, aromatic ghee.' },
    { q: 'What is the shelf life?', a: 'Our ghee lasts 6+ months when stored in a cool, dry place away from sunlight.' },
    ...common,
  ];
  return [
    { q: 'How should I store this product?', a: 'Please refer to the storage instructions on the label. Most dairy products should be refrigerated.' },
    ...common,
  ];
};

const RatingBar = ({ star, count, total }) => {
  const pct = total > 0 ? (count / total) * 100 : 0;
  return (
    <div className="flex items-center gap-2">
      <span className="text-xs text-surface-500 w-6 text-right">{star}★</span>
      <div className="flex-1 h-2 bg-surface-100 rounded-full overflow-hidden">
        <motion.div initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.6, delay: 0.1 * (5 - star) }} className="h-full bg-amber-400 rounded-full" />
      </div>
      <span className="text-xs text-surface-400 w-6">{count}</span>
    </div>
  );
};

const FaqItem = ({ faq, isOpen, onToggle }) => (
  <div className="border border-surface-200 rounded-xl overflow-hidden bg-white">
    <button onClick={onToggle} className="w-full flex items-center justify-between px-5 py-3.5 text-left group">
      <span className="text-sm font-semibold text-surface-800 group-hover:text-primary-700 transition-colors pr-4">{faq.q}</span>
      <motion.span animate={{ rotate: isOpen ? 180 : 0 }} transition={{ duration: 0.2 }} className="shrink-0">
        <ChevIc c="w-4 h-4 text-surface-400" />
      </motion.span>
    </button>
    <AnimatePresence>
      {isOpen && (
        <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.25 }}>
          <div className="px-5 pb-4 text-sm text-surface-600 leading-relaxed border-t border-surface-100 pt-3">{faq.a}</div>
        </motion.div>
      )}
    </AnimatePresence>
  </div>
);

const TABS = ['Details', 'Reviews', 'FAQs'];

const PublicProductDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addItem, getItemCount } = useCart();
  const { isFavorite, toggleFavorite } = useFavorites();
  const { isAuthenticated } = useAuth();
  const { localizePath, localizeProduct, t } = useLanguage();
  const [product, setProduct] = useState(null);
  const [allProducts, setAllProducts] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [qty, setQty] = useState(1);
  const [tab, setTab] = useState(0);
  const [openFaq, setOpenFaq] = useState(null);
  const [imgHover, setImgHover] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    setTab(0); setOpenFaq(null); setQty(1);
    const fetchData = async () => {
      try {
        const products = await orderService.getPublicProducts();
        setAllProducts(products);
        const found = products.find((p) => p._id === id);
        if (!found) { navigate(localizePath('/shop')); return; }
        setProduct(found);
        try {
          const allReviews = await feedbackService.getPublic();
          setReviews(allReviews.filter((r) => (r.product?._id === id || r.product === id) && r.user?.name));
        } catch { /* optional */ }
      } catch { navigate(localizePath('/shop')); }
      finally { setLoading(false); }
    };
    fetchData();
  }, [id, localizePath, navigate]);

  if (loading) return <div className="min-h-screen flex items-center justify-center"><LoadingSpinner /></div>;
  if (!product) return null;

  const displayProduct = localizeProduct(product);
  const img = getProductImage(product);
  const favorite = isFavorite(product._id);
  const delivery = getDeliveryEstimate(product);
  const avgRating = reviews.length > 0 ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0;
  const cartCount = getItemCount();
  const warnings = getWarnings(product.category);
  const description = displayProduct.description || getDesc(product.category);
  const faqs = getFaqs(product.category);
  const ratingCounts = [5, 4, 3, 2, 1].map((star) => ({ star, count: reviews.filter((r) => r.rating === star).length }));
  const related = allProducts.filter((p) => p._id !== id && p.category?.toLowerCase() === product.category?.toLowerCase()).slice(0, 4);
  const reviewLink = localizePath(isAuthenticated ? `/orders/reviews?product=${product._id}&new=1` : '/login');
  const reviewLinkState = isAuthenticated ? undefined : { from: { pathname: localizePath(`/shop/${product._id}`) } };

  const handleAddToCart = () => {
    for (let i = 0; i < qty; i++) addItem(product);
    toast.success(`${qty}× ${displayProduct.name} ${t('Added to Cart')}`, { autoClose: 1500 });
  };

  return (
    <div className="min-h-screen pt-24 pb-16">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Breadcrumbs */}
        <nav className="flex items-center gap-2 text-xs text-surface-400">
          <Link to={localizePath('/')} className="hover:text-primary-600 transition-colors">{t('Home')}</Link>
          <span>/</span>
          <Link to={localizePath('/shop')} className="hover:text-primary-600 transition-colors">{t('Shop')}</Link>
          <span>/</span>
          <Link to={localizePath(`/shop?cat=${product.category}`)} className="hover:text-primary-600 transition-colors capitalize">{t(product.category)}</Link>
          <span>/</span>
          <span className="text-surface-700 font-medium truncate max-w-[200px]">{displayProduct.name}</span>
          {cartCount > 0 && (
            <Link to={localizePath('/shop/cart')} className="ml-auto flex items-center gap-1.5 px-3.5 py-1.5 bg-gradient-to-r from-primary-600 to-emerald-600 text-white rounded-full text-xs font-bold shadow-md hover:shadow-lg transition-all">
              <CartIc c="w-3.5 h-3.5" /> {t('Cart')} ({cartCount})
            </Link>
          )}
        </nav>

        {/* Main Product Card */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="bg-white rounded-2xl border border-surface-200 overflow-hidden shadow-sm">
          <div className="grid grid-cols-1 lg:grid-cols-2">
            {/* Image */}
            <div
              className="relative h-72 sm:h-96 lg:h-full min-h-[420px] bg-gradient-to-br from-primary-50 via-emerald-50/50 to-accent-50 flex items-center justify-center overflow-hidden cursor-zoom-in"
              onMouseEnter={() => setImgHover(true)}
              onMouseLeave={() => setImgHover(false)}
            >
              {img ? (
                <motion.img src={img} alt={displayProduct.name} className="w-full h-full object-cover" animate={{ scale: imgHover ? 1.08 : 1 }} transition={{ duration: 0.5 }} />
              ) : (
                <span className="text-8xl">{getCategoryEmoji(product.category)}</span>
              )}
              <span className="absolute top-4 left-4 px-3 py-1.5 bg-white/90 backdrop-blur-sm text-xs font-semibold uppercase text-primary-700 rounded-full shadow-sm">{t(product.category)}</span>
            </div>

            {/* Info */}
            <div className="p-6 lg:p-8 flex flex-col">
              <div className="flex-1">
                <div className="mb-2 flex items-start justify-between gap-4">
                  <h1 className="text-2xl lg:text-3xl font-bold text-surface-800">{displayProduct.name}</h1>
                  <button
                    type="button"
                    onClick={() => toggleFavorite(product)}
                    aria-pressed={favorite}
                    className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold transition-all ${
                      favorite
                        ? 'border-red-200 bg-red-50 text-red-600'
                        : 'border-surface-200 bg-white text-surface-500 hover:border-red-200 hover:text-red-500'
                    }`}
                  >
                    <HeartIc active={favorite} c="w-4 h-4" />
                    {favorite ? 'Saved' : 'Save'}
                  </button>
                </div>
                <div className="flex items-center gap-2 mb-4">
                  {reviews.length > 0 ? (
                    <button onClick={() => setTab(1)} className="flex items-center gap-1 hover:opacity-80 transition-opacity">
                      <StarRating rating={avgRating} count={reviews.length} size="text-base" />
                    </button>
                  ) : (
                    <span className="text-sm text-surface-400 italic">No reviews yet</span>
                  )}
                </div>
                <div className="mb-5 pb-5 border-b border-surface-100">
                  <span className="text-3xl font-bold bg-gradient-to-r from-primary-600 to-emerald-600 bg-clip-text text-transparent">{formatCurrency(product.price)}</span>
                  <span className="text-sm text-surface-400 ml-1">{t('per')} {t(product.unit)}</span>
                </div>
                <p className="text-sm text-surface-600 leading-relaxed mb-5">{description}</p>
                <div className={`inline-flex items-center gap-2 px-3 py-2 ${delivery.bgColor} border ${delivery.borderColor} rounded-xl mb-4`}>
                  <span className="text-base">🚚</span>
                  <span className={`text-sm font-semibold ${delivery.color}`}>{delivery.label}</span>
                </div>
                <div className="space-y-2 mb-5">
                  {FEATURES.map((f, i) => (
                    <div key={i} className="flex items-center gap-2.5">
                      <span className="text-sm">{f.icon}</span>
                      <span className="text-xs text-surface-600">{f.text}</span>
                    </div>
                  ))}
                </div>
                {warnings.length > 0 && (
                  <div className="space-y-2 mb-5">
                    {warnings.map((w, i) => (
                      <div key={i} className={`flex items-start gap-2.5 px-3 py-2.5 rounded-xl text-xs leading-relaxed ${w.t === 'w' ? 'bg-amber-50 border border-amber-200 text-amber-700' : 'bg-blue-50 border border-blue-200 text-blue-700'}`}>
                        <span className="shrink-0">{w.t === 'w' ? '⚠️' : 'ℹ️'}</span>
                        <span>{w.text}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              {/* Quantity + Add to Cart */}
              <div className="flex items-center gap-4 pt-5 border-t border-surface-100">
                <div className="flex items-center border border-surface-200 rounded-xl overflow-hidden">
                  <button onClick={() => setQty((q) => Math.max(1, q - 1))} className="px-3 py-2.5 hover:bg-surface-50 transition-colors"><MinusIc c="w-4 h-4 text-surface-500" /></button>
                  <span className="px-4 py-2.5 text-sm font-bold text-surface-800 min-w-[3rem] text-center border-x border-surface-200">{qty}</span>
                  <button onClick={() => setQty((q) => Math.min(50, q + 1))} className="px-3 py-2.5 hover:bg-surface-50 transition-colors"><PlusIc c="w-4 h-4 text-surface-500" /></button>
                </div>
                <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} onClick={handleAddToCart}
                  className="flex-1 flex items-center justify-center gap-2 py-3 bg-gradient-to-r from-primary-600 to-emerald-600 text-white font-bold rounded-xl shadow-lg shadow-primary-500/20 hover:shadow-xl transition-all">
                  <CartIc c="w-5 h-5" /> Add to Cart — {formatCurrency(product.price * qty)}
                </motion.button>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Trust Strip */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {TRUST.map((t, i) => (
            <motion.div key={i} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 * i }}
              className="flex items-center gap-3 p-3 bg-white rounded-xl border border-surface-200">
              <span className="text-xl">{t.icon}</span>
              <div><p className="text-xs font-bold text-surface-800">{t.title}</p><p className="text-[10px] text-surface-400">{t.desc}</p></div>
            </motion.div>
          ))}
        </div>

        {/* Tabs Section */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="bg-white rounded-2xl border border-surface-200 overflow-hidden shadow-sm">
          {/* Tab Headers */}
          <div className="flex border-b border-surface-200">
            {TABS.map((label, i) => (
              <button key={label} onClick={() => setTab(i)}
                className={`flex-1 py-4 text-sm font-semibold transition-all relative ${tab === i ? 'text-primary-700' : 'text-surface-400 hover:text-surface-600'}`}>
                {label} {i === 1 && reviews.length > 0 && <span className="ml-1 text-xs">({reviews.length})</span>}
                {tab === i && <motion.div layoutId="tab-indicator" className="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r from-primary-600 to-emerald-600" />}
              </button>
            ))}
          </div>

          <div className="p-6">
            <AnimatePresence mode="wait">
              {/* Details Tab */}
              {tab === 0 && (
                <motion.div key="details" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.2 }}>
                  <h3 className="text-base font-bold text-surface-800 mb-3">{t('About')} {displayProduct.name}</h3>
                  <p className="text-sm text-surface-600 leading-relaxed mb-5">{description}</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="p-4 rounded-xl bg-surface-50 border border-surface-100">
                      <p className="text-xs font-bold text-surface-700 mb-2">Product Details</p>
                      <div className="space-y-2 text-xs">
                        <div className="flex justify-between"><span className="text-surface-400">{t('Category')}</span><span className="font-semibold text-surface-700 capitalize">{t(product.category)}</span></div>
                        <div className="flex justify-between"><span className="text-surface-400">{t('Unit')}</span><span className="font-semibold text-surface-700">{t(product.unit)}</span></div>
                        <div className="flex justify-between"><span className="text-surface-400">Price</span><span className="font-semibold text-primary-700">{formatCurrency(product.price)}</span></div>
                        <div className="flex justify-between"><span className="text-surface-400">Availability</span><span className="font-semibold text-emerald-600">In Stock</span></div>
                      </div>
                    </div>
                    <div className="p-4 rounded-xl bg-surface-50 border border-surface-100">
                      <p className="text-xs font-bold text-surface-700 mb-2">Storage & Handling</p>
                      <div className="space-y-2">
                        {warnings.map((w, i) => (
                          <p key={i} className="text-xs text-surface-600 flex items-start gap-2"><span className="shrink-0">{w.t === 'w' ? '⚠️' : 'ℹ️'}</span>{w.text}</p>
                        ))}
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* Reviews Tab */}
              {tab === 1 && (
                <motion.div key="reviews" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.2 }}>
                  {reviews.length > 0 ? (
                    <>
                      <div className="flex justify-end mb-4">
                        <Link
                          to={reviewLink}
                          state={reviewLinkState}
                          className="inline-flex items-center justify-center px-4 py-2 rounded-xl bg-primary-50 text-primary-700 border border-primary-200 text-sm font-bold hover:bg-primary-100 transition-colors"
                        >
                          {isAuthenticated ? 'Write a Review' : 'Login to Write a Review'}
                        </Link>
                      </div>
                      <div className="flex flex-col sm:flex-row gap-6 pb-6 mb-6 border-b border-surface-100">
                        <div className="flex flex-col items-center justify-center sm:min-w-[140px]">
                          <span className="text-4xl font-bold text-surface-800">{avgRating.toFixed(1)}</span>
                          <StarRating rating={avgRating} size="text-base" />
                          <span className="text-xs text-surface-400 mt-1">{reviews.length} review{reviews.length !== 1 ? 's' : ''}</span>
                        </div>
                        <div className="flex-1 space-y-1.5">
                          {ratingCounts.map(({ star, count }) => <RatingBar key={star} star={star} count={count} total={reviews.length} />)}
                        </div>
                      </div>
                      <div className="space-y-4">
                        {reviews.map((review) => (
                          <div key={review._id} className="border-b border-surface-100 last:border-0 pb-4 last:pb-0">
                            <div className="flex items-center gap-3 mb-2">
                              <div className="w-9 h-9 rounded-full bg-gradient-to-br from-primary-400 to-emerald-500 flex items-center justify-center text-white font-bold text-sm shadow-sm">{review.user?.name?.charAt(0) || '?'}</div>
                              <div className="flex-1">
                                <p className="text-sm font-semibold text-surface-800">{review.user?.name}</p>
                                <div className="flex flex-wrap items-center gap-2">
                                  <StarRating rating={review.rating} size="text-xs" />
                                  {review.verifiedPurchase && (
                                    <span className="inline-flex px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-100 text-[10px] font-bold">
                                      Verified Purchase
                                    </span>
                                  )}
                                </div>
                              </div>
                              <span className="text-xs text-surface-400">{new Date(review.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                            </div>
                            {review.comment && <p className="text-sm text-surface-600 leading-relaxed ml-12">{review.comment}</p>}
                          </div>
                        ))}
                      </div>
                    </>
                  ) : (
                    <div className="text-center py-10">
                      <span className="text-4xl block mb-3">⭐</span>
                      <p className="text-sm text-surface-500">No reviews yet for this product.</p>
                      <Link
                        to={reviewLink}
                        state={reviewLinkState}
                        className="text-sm text-primary-600 font-semibold hover:text-primary-700 mt-2 inline-block"
                      >
                        {isAuthenticated ? 'Write a review' : 'Login to write a review'}
                      </Link>
                    </div>
                  )}
                </motion.div>
              )}

              {/* FAQs Tab */}
              {tab === 2 && (
                <motion.div key="faqs" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.2 }} className="space-y-3">
                  {faqs.map((faq, i) => (
                    <FaqItem key={i} faq={faq} isOpen={openFaq === i} onToggle={() => setOpenFaq(openFaq === i ? null : i)} />
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>

        {/* Related Products */}
        {related.length > 0 && (
          <div>
            <h2 className="text-lg font-bold text-surface-800 mb-4">You May Also Like</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {related.map((p) => {
                const displayRelatedProduct = localizeProduct(p);
                const pImg = getProductImage(p);
                return (
                  <Link key={p._id} to={localizePath(`/shop/${p._id}`)} className="group bg-white rounded-xl border border-surface-200 overflow-hidden hover:shadow-lg hover:border-primary-200 transition-all">
                    <div className="h-32 bg-gradient-to-br from-primary-50 to-emerald-50 overflow-hidden">
                      {pImg ? <img src={pImg} alt={displayRelatedProduct.name} loading="lazy" decoding="async" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" /> : <div className="w-full h-full flex items-center justify-center text-4xl">{getCategoryEmoji(p.category)}</div>}
                    </div>
                    <div className="p-3">
                      <h3 className="text-sm font-bold text-surface-800 truncate group-hover:text-primary-700 transition-colors">{displayRelatedProduct.name}</h3>
                      <p className="text-sm font-bold bg-gradient-to-r from-primary-600 to-emerald-600 bg-clip-text text-transparent mt-1">{formatCurrency(p.price)}</p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default PublicProductDetail;

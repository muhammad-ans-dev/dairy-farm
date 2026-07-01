/**
 * PublicShop — Dedicated shop page with product grid, category filters,
 * descriptions, trust badges, and FAQ accordion
 */
import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useCart } from '../../context/CartContext';
import orderService from '../../services/orderService';
import { getCategoryEmoji } from '../../utils/productImages';
import { toast } from 'react-toastify';
import { useLanguage } from '../../i18n/LanguageContext';
import BilingualHeading from '../../components/i18n/BilingualHeading';

/* ── Icons ── */
const Icon = ({ d, className = 'w-5 h-5' }) => (
  <svg className={className} fill="none" stroke="currentColor" strokeWidth={1.7} viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" d={d} />
  </svg>
);
const SearchIcon = (p) => <Icon {...p} d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />;
const CartIcon = (p) => <Icon {...p} d="M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 00-3 3h15.75m-12.75-3h11.218c1.121 0 2.002-.881 1.745-1.97l-1.654-7.001A1.125 1.125 0 0016.97 4.5H6.606" />;
const ChevronDownIcon = (p) => <Icon {...p} d="M19.5 8.25l-7.5 7.5-7.5-7.5" />;
const CheckCircleIcon = (p) => <Icon {...p} d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />;
const TruckIcon = (p) => <Icon {...p} d="M8.25 18.75a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 01-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h1.125c.621 0 1.129-.504 1.09-1.124a17.902 17.902 0 00-3.213-9.193l-1.586-2.207A2.25 2.25 0 0014.79 5.25H12M8.25 18.75H12m0 0V5.25m0 13.5h3.75" />;
const ShieldIcon = (p) => <Icon {...p} d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />;
const LeafIcon = (p) => <Icon {...p} d="M12 21c-4-4-8-7.5-8-12a8 8 0 0116 0c0 4.5-4 8-8 12z" />;

const CATEGORIES = ['All', 'Milk', 'Ghee', 'Cheese', 'Butter', 'Yogurt'];

const TRUST_ITEMS = [
  { icon: <TruckIcon className="w-6 h-6" />, title: 'Free Delivery', desc: 'On all orders across the city' },
  { icon: <ShieldIcon className="w-6 h-6" />, title: 'Quality Assured', desc: 'Lab tested & certified products' },
  { icon: <LeafIcon className="w-6 h-6" />, title: '100% Natural', desc: 'No preservatives or chemicals' },
  { icon: <CheckCircleIcon className="w-6 h-6" />, title: 'Fresh Daily', desc: 'Sourced fresh every morning' },
];

const SHOP_FAQS = [
  { q: 'How fresh are your dairy products?', a: 'All our products are sourced fresh every morning directly from our own farm. Milk is delivered within hours of milking, and other products like ghee, butter, and cheese are prepared in small batches to ensure maximum freshness.' },
  { q: 'Do you deliver to my area?', a: 'We deliver across the city and surrounding areas. Delivery is completely free on all orders. You can check delivery availability by placing an order — if your area is covered, you\'ll see the estimated delivery time at checkout.' },
  { q: 'What payment methods do you accept?', a: 'We accept Cash on Delivery (COD) and manual bank transfer. Bank transfer payments stay pending until admin verification.' },
  { q: 'How should I store dairy products?', a: 'Milk and yogurt should be refrigerated at 4°C or below. Butter and cheese should also be kept refrigerated. Ghee can be stored at room temperature in a cool, dry place away from sunlight for up to 6 months.' },
  { q: 'Can I return or exchange products?', a: 'If you receive a damaged or spoiled product, please contact us within 24 hours of delivery with a photo. We\'ll arrange a replacement or full refund immediately. Customer satisfaction is our top priority.' },
  { q: 'Are your products organic?', a: 'Our products are 100% natural with no preservatives, chemicals, or additives. Our cattle are ethically raised and well-fed. While we follow organic practices, we are in the process of obtaining formal organic certification.' },
  { q: 'What is the minimum order amount?', a: 'There is no minimum order amount. You can order as little as a single item and still enjoy free delivery.' },
  { q: 'How can I track my order?', a: 'Once your order is placed, you can track its status from your account under "My Orders". You\'ll also receive notifications when your order is out for delivery.' },
];

/* ── FAQ Accordion Item ── */
const FaqItem = ({ faq, isOpen, onToggle, index }) => (
  <motion.div
    initial={{ opacity: 0, y: 12 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true }}
    transition={{ delay: index * 0.05, duration: 0.4 }}
    className="border border-surface-200 rounded-xl overflow-hidden bg-white hover:shadow-sm transition-shadow"
  >
    <button
      onClick={onToggle}
      className="w-full flex items-center justify-between px-5 py-4 text-left group"
    >
      <span className="text-sm font-semibold text-surface-800 group-hover:text-primary-700 transition-colors pr-4">{faq.q}</span>
      <motion.span
        animate={{ rotate: isOpen ? 180 : 0 }}
        transition={{ duration: 0.25 }}
        className="shrink-0"
      >
        <ChevronDownIcon className="w-4 h-4 text-surface-400" />
      </motion.span>
    </button>
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="px-5 pb-4 text-sm text-surface-600 leading-relaxed border-t border-surface-100 pt-3">
            {faq.a}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  </motion.div>
);

import ProductCard from '../../components/public/ProductCard';

/* ── Main Component ── */
const PublicShop = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [openFaq, setOpenFaq] = useState(null);
  const { addItem, getItemCount } = useCart();
  const { localizePath, localizeProduct, t } = useLanguage();
  const productsRef = useRef(null);
  const cartCount = getItemCount();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    orderService.getPublicProducts().then(setProducts).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const filtered = products.filter((product) => {
    const p = localizeProduct(product);
    const matchCat = activeCategory === 'All' || p.category?.toLowerCase() === activeCategory.toLowerCase();
    const matchSearch = !searchQuery ||
      p.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t(p.category)?.toLowerCase().includes(searchQuery.toLowerCase());
    return matchCat && matchSearch;
  });

  const handleAdd = (product) => {
    addItem(product);
    toast.success(`${localizeProduct(product).name} ${t('Added to Cart')}`, { autoClose: 1200 });
  };

  const categories = CATEGORIES.filter((c) => c === 'All' || products.some((p) => p.category?.toLowerCase() === c.toLowerCase()));

  return (
    <div className="min-h-screen">
      {/* Hero Banner */}
      <section className="relative bg-gradient-to-br from-surface-900 via-primary-900 to-emerald-900 pt-28 pb-16 sm:pt-32 sm:pb-20 overflow-hidden">
        <div className="absolute inset-0 opacity-10" style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.08'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E\")" }} />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-center"
          >
            <span className="inline-block px-4 py-1.5 bg-white/10 backdrop-blur-sm border border-white/20 rounded-full text-xs font-semibold text-emerald-300 uppercase tracking-wider mb-4">
              {t('Farm Fresh Dairy Products')}
            </span>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white mb-4 leading-tight">
              <BilingualHeading
                english="Our Product Collection"
                urdu="ہماری ڈیری مصنوعات"
                englishHighlight="Product"
                urduHighlight="ڈیری مصنوعات"
                highlightClassName="bg-gradient-to-r from-emerald-400 to-teal-300 bg-clip-text text-transparent"
              />
            </h1>
            <p className="text-base sm:text-lg text-white/60 max-w-2xl mx-auto mb-8">
              {t('100% natural, farm-fresh dairy products delivered straight from our ethically-raised cattle to your doorstep. No preservatives, no chemicals — just pure goodness.')}
            </p>
            {/* Search Bar */}
            <div className="max-w-md mx-auto relative">
              <SearchIcon className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-surface-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search products..."
                className="w-full pl-12 pr-4 py-3.5 bg-white/10 backdrop-blur-sm border border-white/20 rounded-2xl text-white placeholder-white/40 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400/40 focus:border-emerald-400/40 transition-all"
              />
            </div>
          </motion.div>
        </div>
      </section>

      {/* Trust Strip */}
      <section className="bg-white border-b border-surface-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {TRUST_ITEMS.map((item, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1, duration: 0.4 }}
                className="flex items-center gap-3 p-3"
              >
                <div className="w-10 h-10 rounded-xl bg-primary-50 text-primary-600 flex items-center justify-center shrink-0">
                  {item.icon}
                </div>
                <div>
                  <p className="text-xs font-bold text-surface-800">{t(item.title)}</p>
                  <p className="text-[10px] text-surface-400">{t(item.desc)}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Category Filters + Products */}
      <section ref={productsRef} className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
        {/* Category Pills */}
        <div className="flex items-center gap-2 mb-8 overflow-x-auto hide-scrollbar pb-1">
          {categories.map((cat) => (
            <motion.button
              key={cat}
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.96 }}
              onClick={() => setActiveCategory(cat)}
              className={`px-5 py-2.5 rounded-xl text-sm font-semibold whitespace-nowrap transition-all duration-200 ${
                activeCategory === cat
                  ? 'bg-gradient-to-r from-primary-600 to-emerald-600 text-white shadow-md shadow-primary-500/20'
                  : 'bg-white border border-surface-200 text-surface-600 hover:border-primary-300 hover:text-primary-700'
              }`}
            >
              {cat !== 'All' && <span className="mr-1.5">{getCategoryEmoji(cat)}</span>}
              {t(cat)}
            </motion.button>
          ))}
          {cartCount > 0 && (
            <Link
              to={localizePath('/shop/cart')}
              className="ml-auto flex items-center gap-1.5 px-4 py-2.5 bg-gradient-to-r from-primary-600 to-emerald-600 text-white rounded-xl text-xs font-bold shadow-md hover:shadow-lg transition-all whitespace-nowrap"
            >
              <CartIcon className="w-4 h-4" /> {t('Cart')} ({cartCount})
            </Link>
          )}
        </div>

        {/* Results Info */}
        <div className="flex items-center justify-between mb-6">
          <p className="text-sm text-surface-500">
            {t('Showing')} <span className="font-bold text-surface-800">{filtered.length}</span> {t(filtered.length === 1 ? 'product' : 'products')}
            {activeCategory !== 'All' && <span> {t('in')} <span className="font-semibold text-primary-600">{t(activeCategory)}</span></span>}
          </p>
        </div>

        {/* Product Grid */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="bg-white rounded-2xl border border-surface-200 overflow-hidden">
                <div className="h-48 skeleton" />
                <div className="p-5 space-y-3">
                  <div className="h-4 skeleton w-3/4" />
                  <div className="h-3 skeleton w-1/2" />
                  <div className="flex justify-between items-center">
                    <div className="h-5 skeleton w-20" />
                    <div className="h-8 skeleton w-16 rounded-xl" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-2xl border border-surface-200">
            <span className="text-5xl block mb-3">🔍</span>
            <h3 className="text-lg font-bold text-surface-700 mb-1">{t('No products found')}</h3>
            <p className="text-sm text-surface-400">{t('Try adjusting your search or category filter')}</p>
            <button onClick={() => { setActiveCategory('All'); setSearchQuery(''); }} className="mt-4 px-5 py-2 text-sm font-semibold text-primary-600 hover:bg-primary-50 rounded-xl transition-colors">
              {t('Clear Filters')}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {filtered.map((product) => (
              <ProductCard key={product._id} product={product} onAdd={handleAdd} />
            ))}
          </div>
        )}
      </section>

      {/* About Our Products */}
      <section className="bg-gradient-to-b from-surface-50 to-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
          <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="text-center mb-12">
            <span className="inline-block px-3 py-1 bg-primary-50 text-primary-700 text-xs font-bold rounded-full uppercase tracking-wider mb-3">{t('Why Choose Us')}</span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-surface-900 mb-3">{t('Pure Dairy, Straight from the Farm')}</h2>
            <p className="text-surface-500 max-w-2xl mx-auto text-sm leading-relaxed">
              {t('At Abdullah Dairy Farm, we take pride in producing the highest quality dairy products. Our cattle are ethically raised on natural feed, and every product is prepared with traditional methods that preserve nutrition and taste.')}
            </p>
          </motion.div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { emoji: '🐄', title: 'Ethically Raised', desc: 'Our cattle roam freely on green pastures. We believe happy, healthy animals produce the best quality milk and dairy products.' },
              { emoji: '🧪', title: 'Lab Tested', desc: 'Every batch undergoes rigorous quality checks and lab testing to ensure it meets the highest standards of purity and nutrition.' },
              { emoji: '🚛', title: 'Farm to Door', desc: 'We eliminate middlemen entirely. Products go from our farm directly to your doorstep — ensuring maximum freshness and fair pricing.' },
            ].map((item, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1, duration: 0.4 }}
                className="bg-white rounded-2xl border border-surface-200 p-6 text-center hover:shadow-lg hover:border-primary-200 transition-all duration-300"
              >
                <span className="text-4xl block mb-3">{item.emoji}</span>
                <h3 className="text-base font-bold text-surface-800 mb-2">{t(item.title)}</h3>
                <p className="text-xs text-surface-500 leading-relaxed">{t(item.desc)}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
        <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="text-center mb-10">
          <span className="inline-block px-3 py-1 bg-primary-50 text-primary-700 text-xs font-bold rounded-full uppercase tracking-wider mb-3">{t('FAQs')}</span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-surface-900 mb-2">{t('Frequently Asked Questions')}</h2>
          <p className="text-surface-500 text-sm">{t('Everything you need to know about our products and services')}</p>
        </motion.div>
        <div className="space-y-3">
          {SHOP_FAQS.map((faq, i) => (
            <FaqItem
              key={i}
              faq={{ q: t(faq.q), a: t(faq.a) }}
              index={i}
              isOpen={openFaq === i}
              onToggle={() => setOpenFaq(openFaq === i ? null : i)}
            />
          ))}
        </div>
      </section>
    </div>
  );
};

export default PublicShop;

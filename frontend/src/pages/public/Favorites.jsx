import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { toast } from 'react-toastify';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import { useCart } from '../../context/CartContext';
import { useFavorites } from '../../context/FavoritesContext';
import { formatCurrency } from '../../utils/helpers';
import { getProductImage, getCategoryEmoji } from '../../utils/productImages';
import { useLanguage } from '../../i18n/LanguageContext';

const Icon = ({ d, className = 'w-5 h-5', fill = 'none' }) => (
  <svg className={className} fill={fill} stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" d={d} />
  </svg>
);

const HeartIcon = ({ active = false, className = 'w-5 h-5' }) => (
  <svg className={className} fill={active ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733C11.285 4.876 9.623 3.75 7.688 3.75 5.098 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z" />
  </svg>
);

const CartIcon = (props) => <Icon {...props} d="M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 00-3 3h15.75m-12.75-3h11.218c1.121 0 2.002-.881 1.745-1.97l-1.654-7.001A1.125 1.125 0 0016.97 4.5H6.606" />;
const ArrowRightIcon = (props) => <Icon {...props} d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />;

const Favorites = () => {
  const { favorites, loading, toggleFavorite } = useFavorites();
  const { addItem, getItemCount } = useCart();
  const { localizePath, localizeProduct, t } = useLanguage();
  const cartCount = getItemCount();

  const handleAddToCart = (product) => {
    addItem(product);
    toast.success(`${localizeProduct(product).name} ${t('Added to Cart')}`);
  };

  if (loading) {
    return (
      <div className="min-h-screen pt-28 flex items-center justify-center">
        <LoadingSpinner />
      </div>
    );
  }

  return (
    <div className="min-h-screen pt-24 pb-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-50 text-rose-600 text-xs font-bold border border-rose-100">
              <HeartIcon active className="w-3.5 h-3.5" /> Saved Products
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-surface-900 mt-3">My Favorites</h1>
            <p className="text-sm text-surface-500 mt-1">Products you saved for quick reordering.</p>
          </div>
          <div className="flex items-center gap-3">
            {cartCount > 0 && (
              <Link
                to={localizePath('/shop/cart')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary-50 text-primary-700 border border-primary-200 text-sm font-semibold hover:bg-primary-100 transition-colors"
              >
                <CartIcon className="w-4 h-4" /> Cart ({cartCount})
              </Link>
            )}
            <Link
              to={localizePath('/shop')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-primary-600 to-emerald-600 text-white text-sm font-bold shadow-md shadow-primary-500/20 hover:shadow-lg transition-all"
            >
              Browse Shop <ArrowRightIcon className="w-4 h-4" />
            </Link>
          </div>
        </div>

        {favorites.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-2xl border border-surface-200 py-20 px-6 text-center"
          >
            <HeartIcon className="w-16 h-16 text-surface-200 mx-auto mb-4" />
            <h2 className="text-xl font-bold text-surface-800">No favorites yet</h2>
            <p className="text-sm text-surface-400 mt-2 mb-6">Tap the heart on any product to save it here.</p>
            <Link
              to={localizePath('/shop')}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-primary-600 to-emerald-600 text-white font-bold shadow-md hover:shadow-lg transition-all"
            >
              Start Shopping
            </Link>
          </motion.div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {favorites.map((product, index) => {
              const displayProduct = localizeProduct(product);
              const img = getProductImage(product);
              return (
                <motion.div
                  key={product._id}
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.04 }}
                  className="bg-white rounded-2xl border border-surface-200 overflow-hidden hover:shadow-xl hover:border-primary-200 transition-all group"
                >
                  <Link to={localizePath(`/shop/${product._id}`)} className="block h-44 bg-gradient-to-br from-primary-50 via-emerald-50/50 to-accent-50 relative overflow-hidden">
                    {img ? (
                      <img src={img} alt={displayProduct.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-5xl">
                        {getCategoryEmoji(product.category)}
                      </div>
                    )}
                    <span className="absolute top-3 left-3 px-2.5 py-1 bg-white/90 backdrop-blur-sm text-[10px] font-bold uppercase text-primary-700 rounded-full shadow-sm">
                      {t(product.category)}
                    </span>
                  </Link>
                  <div className="p-4">
                    <div className="flex items-start justify-between gap-3">
                      <Link to={localizePath(`/shop/${product._id}`)} className="text-base font-bold text-surface-900 hover:text-primary-700 transition-colors line-clamp-1">
                        {displayProduct.name}
                      </Link>
                      <button
                        type="button"
                        onClick={() => toggleFavorite(product)}
                        aria-label={`${t('Remove')} ${displayProduct.name}`}
                        className="w-9 h-9 shrink-0 rounded-full bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center hover:bg-rose-100 transition-colors"
                      >
                        <HeartIcon active className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-xs text-surface-400 mt-1 line-clamp-2 min-h-[2rem]">
                      {displayProduct.description || displayProduct.name}
                    </p>
                    <div className="flex items-center justify-between gap-3 mt-4">
                      <div>
                        <p className="text-base font-extrabold text-primary-700">{formatCurrency(product.price)}</p>
                        <p className="text-[11px] text-surface-400">{t('per')} {t(product.unit)}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleAddToCart(product)}
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-primary-600 text-white text-xs font-bold hover:bg-primary-700 transition-colors"
                      >
                        <CartIcon className="w-3.5 h-3.5" /> Add
                      </button>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default Favorites;

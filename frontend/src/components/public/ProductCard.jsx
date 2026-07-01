import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { formatCurrency } from '../../utils/helpers';
import { getProductImage, getCategoryEmoji } from '../../utils/productImages';
import { useFavorites } from '../../context/FavoritesContext';
import { useLanguage } from '../../i18n/LanguageContext';

const HeartIcon = ({ active }) => (
  <svg className="w-4 h-4" fill={active ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733C11.285 4.876 9.623 3.75 7.688 3.75 5.098 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z" />
  </svg>
);

const ProductCard = ({ product, onAdd }) => {
  const img = getProductImage(product);
  const { localizePath, localizeProduct, t } = useLanguage();
  const displayProduct = localizeProduct(product);
  const { isFavorite, toggleFavorite } = useFavorites();
  const favorite = isFavorite(product._id);

  let rating = product.rating || 0;
  let reviews = product.numReviews || 0;

  const renderStars = (r) => {
    if (r === 0) return <span className="text-surface-300 tracking-wider">☆☆☆☆☆</span>;
    return (
      <div className="flex text-amber-400 tracking-wider">
        {'★'.repeat(Math.floor(r))}
        {r % 1 !== 0 ? '★' : '' /* Simple fallback for half star if no icon */}
        {'☆'.repeat(5 - Math.ceil(r))}
      </div>
    );
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.45 }}
      className="group relative bg-white rounded-[20px] border border-surface-200 overflow-hidden hover:shadow-[0_8px_30px_rgb(0,0,0,0.08)] hover:border-surface-300 transition-all duration-300 flex flex-col"
    >
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          toggleFavorite(product);
        }}
        aria-label={favorite ? `${t('Remove')} ${displayProduct.name}` : `${t('Add')} ${displayProduct.name}`}
        aria-pressed={favorite}
        className={`absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full border shadow-sm backdrop-blur-md transition-all ${
          favorite
            ? 'border-red-200 bg-red-50 text-red-500'
            : 'border-white/70 bg-white/90 text-surface-500 hover:text-red-500'
        }`}
      >
        <HeartIcon active={favorite} />
      </button>

      <Link to={localizePath(`/shop/${product._id}`)} className="block relative h-48 sm:h-52 bg-surface-50 overflow-hidden">
        {img ? (
          <img
            src={img}
            alt={displayProduct.name}
            loading="lazy"
            decoding="async"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary-50 to-emerald-50">
            <span className="text-6xl">{getCategoryEmoji(product.category)}</span>
          </div>
        )}
        <span className="absolute top-3 left-3 px-3 py-1 bg-white/95 backdrop-blur-md text-[10px] font-extrabold uppercase text-surface-800 rounded-full shadow-sm tracking-widest">
          {t(product.category)}
        </span>
      </Link>

      <div className="p-5 flex flex-col flex-1">
        {/* Title */}
        <Link to={localizePath(`/shop/${product._id}`)} className="no-underline">
          <h3 className="text-[19px] font-bold text-surface-900 group-hover:text-primary-700 transition-colors leading-tight mb-2">
            {displayProduct.name}
          </h3>
        </Link>

        {/* Rating & Reviews */}
        {reviews > 0 ? (
          <div className="flex items-center gap-1.5 mb-3.5">
            <div className="text-[13px]">{renderStars(rating)}</div>
            <span className="text-surface-400 text-xs font-medium">({reviews})</span>
          </div>
        ) : null}

        {/* Unit & Description */}
        <p className="text-[13px] font-semibold text-surface-400 mb-2">{t('per')} {t(product.unit)}</p>
        <p className="text-[13px] text-surface-500 line-clamp-2 leading-relaxed mb-5 flex-1">
          {displayProduct.description || `${displayProduct.name}`}
        </p>

        {/* Price & Actions */}
        <div className="flex items-center gap-2 mt-auto">
          <span className="text-[22px] font-extrabold text-primary-600 tracking-tight flex-1">
            {formatCurrency(product.price)}
          </span>
          <Link
            to={localizePath(`/shop/${product._id}`)}
            className="px-4 py-2.5 border border-surface-200 text-surface-600 text-sm font-semibold rounded-xl hover:border-primary-300 hover:text-primary-600 transition-colors no-underline"
          >
            {t('View Details')}
          </Link>
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={(e) => {
              e.preventDefault();
              onAdd(product);
            }}
            className="flex items-center justify-center w-11 h-11 bg-primary-600 text-white rounded-xl shadow-[0_4px_12px_rgba(16,185,129,0.25)] hover:bg-primary-700 hover:shadow-[0_6px_16px_rgba(16,185,129,0.35)] transition-all"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
            </svg>
          </motion.button>
        </div>
      </div>
    </motion.div>
  );
};

export default ProductCard;

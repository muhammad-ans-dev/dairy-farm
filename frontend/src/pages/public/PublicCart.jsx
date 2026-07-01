/**
 * PublicCart — Public-facing cart page (no auth required)
 * Checkout button redirects to login if not authenticated
 */
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'react-toastify';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../hooks/useAuth';
import { formatCurrency } from '../../utils/helpers';
import { getProductImage, getCategoryEmoji } from '../../utils/productImages';
import { useLanguage } from '../../i18n/LanguageContext';

/* ── SVG Icons ── */
const Icon = ({ d, className = 'w-5 h-5' }) => (
  <svg className={className} fill="none" stroke="currentColor" strokeWidth={1.7} viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" d={d} />
  </svg>
);
const TrashIcon = (p) => <Icon {...p} d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />;
const MinusIcon = (p) => <Icon {...p} d="M19.5 12h-15" />;
const PlusIcon = (p) => <Icon {...p} d="M12 4.5v15m7.5-7.5h-15" />;
const ArrowLeftIcon = (p) => <Icon {...p} d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />;
const LockIcon = (p) => <Icon {...p} d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />;
const ShoppingBagIcon = (p) => <Icon {...p} d="M15.75 10.5V6a3.75 3.75 0 10-7.5 0v4.5m11.356-1.993l1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 01-1.12-1.243l1.264-12A1.125 1.125 0 015.513 7.5h12.974c.576 0 1.059.435 1.119 1.007zM8.625 10.5a.375.375 0 11-.75 0 .375.375 0 01.75 0zm7.5 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />;

const PublicCart = () => {
  const { items, removeItem, updateQty, refreshCart, getTotal, getItemCount } = useCart();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const { localizePath, localizeProduct, t } = useLanguage();
  const [checkingCart, setCheckingCart] = useState(false);
  const [cartNotice, setCartNotice] = useState(null);
  const total = getTotal();
  const itemCount = getItemCount();

  const handleCheckout = async () => {
    setCheckingCart(true);
    try {
      const report = await refreshCart();
      if (report.changed) {
        setCartNotice(report);
        if (report.items.length === 0) {
          toast.warn(t('Your cart was updated and is now empty.'));
        } else {
          toast.info(t('Your cart was updated. Please review before checkout.'));
        }
        return;
      }

      setCartNotice(null);
      if (isAuthenticated) {
        navigate(localizePath('/checkout'));
      } else {
        navigate(localizePath('/login'), { state: { from: { pathname: localizePath('/checkout') } } });
      }
    } catch {
      toast.error(t('Could not refresh cart. Please try again before checkout.'));
    } finally {
      setCheckingCart(false);
    }
  };

  return (
    <div className="min-h-screen pt-24 pb-16">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-surface-800">Shopping Cart</h1>
            <p className="text-sm text-surface-400 mt-0.5">
              {itemCount} {t(itemCount === 1 ? 'item' : 'items')} {t('in your cart')}
            </p>
          </div>
          <Link to={localizePath('/shop')} className="flex items-center gap-2 text-sm text-surface-500 hover:text-primary-600 transition-colors font-medium">
            <ArrowLeftIcon className="w-4 h-4" /> Continue Shopping
          </Link>
        </div>

        {cartNotice?.changes?.length > 0 && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4">
            <p className="text-sm font-bold text-amber-800">Cart updated with latest product details</p>
            <ul className="mt-2 space-y-1">
              {cartNotice.changes.slice(0, 4).map((change, index) => (
                <li key={`${change.type}-${change.name}-${index}`} className="text-xs text-amber-700">
                  {change.message}
                </li>
              ))}
              {cartNotice.changes.length > 4 && (
                <li className="text-xs text-amber-700">And {cartNotice.changes.length - 4} more update(s).</li>
              )}
            </ul>
          </div>
        )}

        {items.length === 0 ? (
          /* Empty Cart */
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center py-20 bg-white rounded-2xl border border-surface-200"
          >
            <ShoppingBagIcon className="w-16 h-16 text-surface-200 mx-auto mb-4" />
            <h2 className="text-xl font-bold text-surface-700 mb-2">Your cart is empty</h2>
            <p className="text-sm text-surface-400 mb-6">Browse our fresh dairy products and add them to your cart.</p>
            <Link
              to={localizePath('/shop')}
              className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-primary-600 to-emerald-600 text-white rounded-xl font-bold shadow-lg hover:shadow-xl transition-all"
            >
              Browse Products
            </Link>
          </motion.div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Cart Items */}
            <div className="lg:col-span-2 space-y-3">
              <AnimatePresence>
                {items.map((item) => {
                  const displayItem = localizeProduct(item);
                  const img = getProductImage(item);
                  return (
                    <motion.div
                      key={item._id}
                      layout
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 20, height: 0 }}
                      className="bg-white rounded-2xl border border-surface-200 p-4 flex gap-4 items-center hover:shadow-md transition-shadow"
                    >
                      {/* Product Image */}
                      <Link to={localizePath(`/shop/${item._id}`)} className="w-20 h-20 rounded-xl bg-gradient-to-br from-primary-50 to-emerald-50 overflow-hidden flex items-center justify-center shrink-0">
                        {img ? (
                          <img src={img} alt={displayItem.name} className="w-full h-full object-cover" />
                        ) : (
                          <span className="text-3xl">{getCategoryEmoji(item.category)}</span>
                        )}
                      </Link>

                      {/* Info */}
                      <div className="flex-1 min-w-0">
                        <Link to={localizePath(`/shop/${item._id}`)} className="text-sm font-bold text-surface-800 hover:text-primary-600 transition-colors block truncate">
                          {displayItem.name}
                        </Link>
                        <p className="text-xs text-surface-400 mt-0.5">{formatCurrency(item.price)} {t('per')} {t(item.unit)}</p>
                        {/* Qty Controls */}
                        <div className="flex items-center gap-2 mt-2">
                          <div className="flex items-center border border-surface-200 rounded-lg overflow-hidden">
                            <button onClick={() => updateQty(item._id, item.qty - 1)} className="px-2 py-1 hover:bg-surface-50 transition-colors">
                              <MinusIcon className="w-3.5 h-3.5 text-surface-500" />
                            </button>
                            <span className="px-3 py-1 text-xs font-bold text-surface-800 border-x border-surface-200">{item.qty}</span>
                            <button onClick={() => updateQty(item._id, item.qty + 1)} className="px-2 py-1 hover:bg-surface-50 transition-colors">
                              <PlusIcon className="w-3.5 h-3.5 text-surface-500" />
                            </button>
                          </div>
                          <button onClick={() => removeItem(item._id)} className="p-1.5 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors" title="Remove">
                            <TrashIcon className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {/* Subtotal */}
                      <div className="text-right shrink-0">
                        <p className="text-base font-bold bg-gradient-to-r from-primary-600 to-emerald-600 bg-clip-text text-transparent">
                          {formatCurrency(item.price * item.qty)}
                        </p>
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>

            {/* Order Summary */}
            <div className="lg:col-span-1">
              <div className="bg-white rounded-2xl border border-surface-200 p-6 sticky top-24">
                <h3 className="text-base font-bold text-surface-800 mb-4">Order Summary</h3>
                <div className="space-y-3 mb-4 pb-4 border-b border-surface-100">
                  <div className="flex justify-between text-sm">
                    <span className="text-surface-500">{t('Subtotal')} ({itemCount} {t(itemCount === 1 ? 'item' : 'items')})</span>
                    <span className="font-semibold text-surface-800">{formatCurrency(total)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-surface-500">Delivery</span>
                    <span className="font-semibold text-emerald-600">Free</span>
                  </div>
                </div>
                <div className="flex justify-between items-center mb-6">
                  <span className="text-base font-bold text-surface-800">Total</span>
                  <span className="text-xl font-bold bg-gradient-to-r from-primary-600 to-emerald-600 bg-clip-text text-transparent">
                    {formatCurrency(total)}
                  </span>
                </div>
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={handleCheckout}
                  disabled={checkingCart}
                  className="w-full flex items-center justify-center gap-2 py-3 bg-gradient-to-r from-primary-600 to-emerald-600 text-white font-bold rounded-xl shadow-lg shadow-primary-500/20 hover:shadow-xl transition-all disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {checkingCart ? (
                    'Checking Cart...'
                  ) : isAuthenticated ? (
                    'Proceed to Checkout'
                  ) : (
                    <>
                      <LockIcon className="w-4 h-4" />
                      Login & Checkout
                    </>
                  )}
                </motion.button>
                {!isAuthenticated && (
                  <p className="text-xs text-surface-400 text-center mt-3">
                    You'll be asked to login before placing your order
                  </p>
                )}
                {/* Trust Badges */}
                <div className="mt-5 pt-5 border-t border-surface-100 space-y-3">
                  {[
                    { icon: '🚚', text: 'Free delivery on all orders' },
                    { icon: '🌿', text: '100% natural, no preservatives' },
                    { icon: '🔒', text: 'Secure & safe checkout' },
                  ].map((t, i) => (
                    <div key={i} className="flex items-center gap-2.5">
                      <span className="text-sm">{t.icon}</span>
                      <span className="text-xs text-surface-500">{t.text}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default PublicCart;

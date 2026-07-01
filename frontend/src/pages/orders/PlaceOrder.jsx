/**
 * PlaceOrder — Multi-step checkout: Cart Review → Delivery → Payment → Order Summary → Confirmation
 * Features:
 * - Cash on Delivery and admin-verified manual bank transfer
 * - Professional order summary review page before final placement
 */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'react-toastify';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../hooks/useAuth';
import orderService from '../../services/orderService';
import customerProfileService from '../../services/customerProfileService';
import websiteContentService from '../../services/websiteContentService';
import { useLanguage } from '../../i18n/LanguageContext';
import { formatCurrency } from '../../utils/helpers';
import { getDeliveryEstimate, getOrderDeliveryEstimate } from '../../utils/deliveryEstimates';
import { mergeLocalizedPaymentSettings } from '../../utils/localizedPaymentSettings';

const STEPS = ['Cart Review', 'Delivery', 'Payment', 'Review Order', 'Confirmation'];

const DEFAULT_BANK_TRANSFER = {
  enabled: true,
  accountTitle: '',
  bankName: '',
  accountNumber: '',
  iban: '',
  instructions: 'Transfer the exact order amount, then enter your reference and upload the receipt during checkout. Your order stays pending until admin verification.',
  safetyNote: 'Only use bank details shown on this website or confirmed by official support. Never share card numbers, PINs, OTPs, or passwords.',
};

const MAX_RECEIPT_SIZE = 2 * 1024 * 1024;
const MAX_RECEIPT_SIZE_LABEL = '2 MB';
const ALLOWED_RECEIPT_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];

const readFileAsDataUrl = (file) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(reader.result);
  reader.onerror = reject;
  reader.readAsDataURL(file);
});

const PlaceOrder = () => {
  const { items, getTotal, clearCart, refreshCart } = useCart();
  const { user } = useAuth();
  const { language, localizePath, localizeProduct, t } = useLanguage();
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [syncingCart, setSyncingCart] = useState(false);
  const [cartNotice, setCartNotice] = useState(null);
  const [orderId, setOrderId] = useState(null);

  const [delivery, setDelivery] = useState({
    deliveryAddress: '',
    deliveryAddressLine2: '',
    phone: '',
    email: user?.email || '',
    comments: '',
  });

  const [paymentMethod, setPaymentMethod] = useState('cod');
  const [bankPayment, setBankPayment] = useState({
    reference: '',
    note: '',
    receiptFile: null,
  });
  const [paymentSettings, setPaymentSettings] = useState(null);
  const [paymentSettingsLoading, setPaymentSettingsLoading] = useState(true);
  const total = getTotal();

  const bankTransferSettings = {
    ...DEFAULT_BANK_TRANSFER,
    ...(paymentSettings?.bankTransfer || {}),
  };
  const bankTransferEnabled = bankTransferSettings.enabled !== false;
  const bankDetailRows = [
    [t('Bank Name'), bankTransferSettings.bankName],
    [t('Account Title'), bankTransferSettings.accountTitle],
    [t('Account Number'), bankTransferSettings.accountNumber],
    [t('IBAN'), bankTransferSettings.iban],
  ].filter(([, value]) => value);

  const nextStep = () => setStep((s) => Math.min(s + 1, 4));
  const prevStep = () => setStep((s) => Math.max(s - 1, 0));
  const goToStep = (s) => setStep(s);

  const syncCartBeforeCheckout = async () => {
    setSyncingCart(true);
    try {
      const report = await refreshCart();
      if (report.changed) {
        setCartNotice(report);
        setStep(0);
        if (report.items.length === 0) {
          toast.warn('Your cart was updated and is now empty.');
        } else {
          toast.info('Your cart was updated. Please review before continuing.');
        }
        return { ok: false, report };
      }

      setCartNotice(null);
      return { ok: true, report };
    } catch {
      toast.error('Could not refresh cart. Please try again before checkout.');
      return { ok: false, report: null };
    } finally {
      setSyncingCart(false);
    }
  };

  useEffect(() => {
    let isMounted = true;
    setPaymentSettingsLoading(true);

    const loadSavedProfile = async () => {
      try {
        const profile = await customerProfileService.getMyProfile();
        if (!isMounted) return;

        setDelivery((prev) => ({
          ...prev,
          deliveryAddress: prev.deliveryAddress || profile.address || '',
          deliveryAddressLine2: prev.deliveryAddressLine2 || profile.addressLine2 || '',
          phone: prev.phone || profile.phoneNumber || '',
          email: prev.email || user?.email || profile.user?.email || '',
        }));
      } catch {
        if (!isMounted) return;
        setDelivery((prev) => ({
          ...prev,
          email: prev.email || user?.email || '',
        }));
      }
    };

    loadSavedProfile();

    return () => {
      isMounted = false;
    };
  }, [user?.email]);

  useEffect(() => {
    let isMounted = true;

    Promise.all([
      websiteContentService.getPublicPage('support', language).catch(() => null),
      language === 'ur'
        ? websiteContentService.getPublicPage('support', 'en').catch(() => null)
        : Promise.resolve(null),
    ])
      .then(([localizedData, englishData]) => {
        if (!isMounted) return;
        setPaymentSettings(mergeLocalizedPaymentSettings(
          localizedData?.content?.payment || {},
          englishData?.content?.payment || {}
        ));
      })
      .catch(() => {
        if (isMounted) setPaymentSettings(DEFAULT_BANK_TRANSFER);
      })
      .finally(() => {
        if (isMounted) setPaymentSettingsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [language]);

  useEffect(() => {
    if (!bankTransferEnabled && paymentMethod === 'bank_transfer') {
      setPaymentMethod('cod');
    }
  }, [bankTransferEnabled, paymentMethod]);

  const handleReceiptFile = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!ALLOWED_RECEIPT_TYPES.includes(file.type)) {
      toast.error('Receipt must be a JPG, PNG, WEBP, or PDF file');
      event.target.value = '';
      setBankPayment((prev) => ({ ...prev, receiptFile: null }));
      return;
    }
    if (file.size > MAX_RECEIPT_SIZE) {
      toast.error(`Receipt file must be ${MAX_RECEIPT_SIZE_LABEL} or smaller`);
      event.target.value = '';
      setBankPayment((prev) => ({ ...prev, receiptFile: null }));
      return;
    }
    setBankPayment((prev) => ({ ...prev, receiptFile: file }));
  };

  const handlePaymentContinue = () => {
    if (paymentMethod === 'bank_transfer') {
      if (!bankPayment.reference.trim()) {
        toast.error('Please add your bank transfer reference');
        return;
      }
      if (!bankPayment.receiptFile) {
        toast.error('Please upload your bank transfer receipt');
        return;
      }
    }
    nextStep();
  };

  const handlePlaceOrder = async () => {
    if (!delivery.deliveryAddress || !delivery.phone) {
      toast.error('Please fill in delivery address and phone number');
      setStep(1);
      return;
    }

    const cartSync = await syncCartBeforeCheckout();
    if (!cartSync.ok) return;

    const checkoutItems = cartSync.report?.items?.length ? cartSync.report.items : items;
    const checkoutTotal = checkoutItems.reduce((sum, item) => sum + item.price * item.qty, 0);
    if (checkoutItems.length === 0) {
      toast.error('Your cart is empty');
      setStep(0);
      return;
    }

    if (paymentMethod === 'bank_transfer' && !bankTransferEnabled) {
      toast.error('Manual bank transfer is not available right now');
      setStep(2);
      return;
    }

    if (paymentMethod === 'bank_transfer' && !bankPayment.reference.trim()) {
      toast.error('Please add your bank transfer reference before placing the order');
      setStep(2);
      return;
    }
    if (paymentMethod === 'bank_transfer' && !bankPayment.receiptFile) {
      toast.error('Please upload your bank transfer receipt before placing the order');
      setStep(2);
      return;
    }

    setSaving(true);
    try {
      const receiptDataUrl = paymentMethod === 'bank_transfer'
        ? await readFileAsDataUrl(bankPayment.receiptFile)
        : '';
      const orderData = {
        items: checkoutItems.map((i) => ({
          product: i.name,
          productId: i._id,
          qty: i.qty,
          price: i.price,
        })),
        total: checkoutTotal,
        customer: user?.name || 'Guest',
        ...delivery,
        paymentMethod,
        paymentReference: paymentMethod === 'bank_transfer' ? bankPayment.reference : '',
        paymentNote: paymentMethod === 'bank_transfer' ? bankPayment.note : '',
        paymentReceipt: paymentMethod === 'bank_transfer' ? {
          fileName: bankPayment.receiptFile.name,
          mimeType: bankPayment.receiptFile.type,
          size: bankPayment.receiptFile.size,
          dataUrl: receiptDataUrl,
        } : undefined,
      };
      const result = await orderService.create(orderData);

      try {
        await customerProfileService.update({
          phoneNumber: delivery.phone,
          address: delivery.deliveryAddress,
          addressLine2: delivery.deliveryAddressLine2,
        });
      } catch {
        // Order is already placed; profile sync can be retried from the profile page.
      }

      setOrderId(result._id);
      clearCart();
      setStep(4);
      toast.success('Order placed successfully!');
    } catch (err) {
      const message = err.response?.data?.message || err.message || 'Failed to place order. Please try again.';
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  if (items.length === 0 && step < 4) {
    return (
      <div className="max-w-xl mx-auto text-center py-20 pt-32 animate-fade-in-up">
        <span className="text-6xl block mb-4">🛒</span>
        <h2 className="text-xl font-bold text-surface-800 mb-2">Your cart is empty</h2>
        <p className="text-surface-400 text-sm mb-6">Add some products before checking out</p>
        <Link to={localizePath('/shop')} className="px-6 py-2.5 bg-gradient-to-r from-primary-600 to-emerald-600 text-white rounded-xl font-semibold">
          Browse Products
        </Link>
      </div>
    );
  }

  const getPaymentLabel = () => {
    if (paymentMethod === 'cod') return 'Cash on Delivery';
    if (paymentMethod === 'bank_transfer') return 'Manual Bank Transfer';
    return 'Cash on Delivery';
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-fade-in-up pt-28 pb-12 px-4">
      <div>
        <h1 className="text-2xl font-bold text-surface-800">Checkout</h1>
        <p className="text-surface-500 text-sm">Complete your order in a few easy steps</p>
      </div>

      {/* Step Indicator */}
      <div className="flex items-center gap-1">
        {STEPS.map((label, i) => (
          <div key={label} className="flex items-center flex-1">
            <div className="flex items-center gap-2 flex-1">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 transition-all ${
                  i <= step
                    ? 'bg-gradient-to-br from-primary-500 to-emerald-600 text-white shadow-md shadow-primary-500/25'
                    : 'bg-surface-200 text-surface-500'
                }`}
              >
                {i < step ? '✓' : i + 1}
              </div>
              <span className={`text-xs font-medium hidden sm:block ${i <= step ? 'text-primary-700' : 'text-surface-400'}`}>
                {label}
              </span>
            </div>
            {i < STEPS.length - 1 && (
              <div className={`h-0.5 flex-1 mx-2 rounded ${i < step ? 'bg-primary-400' : 'bg-surface-200'}`} />
            )}
          </div>
        ))}
      </div>

      {cartNotice?.changes?.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4">
          <p className="text-sm font-bold text-amber-800">Cart updated with latest product details</p>
          <ul className="mt-2 space-y-1">
            {cartNotice.changes.slice(0, 5).map((change, index) => (
              <li key={`${change.type}-${change.name}-${index}`} className="text-xs text-amber-700">
                {change.message}
              </li>
            ))}
            {cartNotice.changes.length > 5 && (
              <li className="text-xs text-amber-700">And {cartNotice.changes.length - 5} more update(s).</li>
            )}
          </ul>
        </div>
      )}

      {/* Step Content */}
      <AnimatePresence mode="wait">
        <motion.div
          key={step}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
          transition={{ duration: 0.25 }}
        >

          {/* ── Step 0: Cart Review ── */}
          {step === 0 && (
            <div className="bg-white rounded-2xl border border-surface-200 p-6 space-y-4">
              <h2 className="text-lg font-bold text-surface-800">Cart Review</h2>
              <div className="divide-y divide-surface-100">
                {items.map((item) => {
                  const displayItem = localizeProduct(item);
                  const del = getDeliveryEstimate(item);
                  return (
                    <div key={item._id} className="flex items-center justify-between py-3">
                      <div>
                        <p className="text-sm font-semibold text-surface-800">{displayItem.name}</p>
                        <p className="text-xs text-surface-400">{formatCurrency(item.price)} × {item.qty}</p>
                        <span className={`inline-flex items-center gap-1 mt-1 px-2 py-0.5 ${del.bgColor} ${del.borderColor} border rounded text-[9px] font-medium ${del.color}`}>
                          {del.icon} {del.label}
                        </span>
                      </div>
                      <p className="font-bold text-surface-800">{formatCurrency(item.price * item.qty)}</p>
                    </div>
                  );
                })}
              </div>

              {/* Estimated Delivery */}
              {(() => {
                const orderDel = getOrderDeliveryEstimate(items);
                return (
                  <div className={`flex items-center gap-3 p-3 rounded-xl ${orderDel.bgColor} border ${orderDel.borderColor}`}>
                    <span className="text-xl">{orderDel.icon}</span>
                    <div>
                      <p className={`text-xs font-bold ${orderDel.color}`}>Estimated Delivery: {orderDel.label}</p>
                      <p className="text-[10px] text-surface-500">{orderDel.description}</p>
                    </div>
                  </div>
                );
              })()}

              <div className="border-t border-surface-200 pt-4 flex justify-between">
                <span className="text-lg font-bold text-surface-800">Total</span>
                <span className="text-xl font-bold bg-gradient-to-r from-primary-600 to-emerald-600 bg-clip-text text-transparent">
                  {formatCurrency(total)}
                </span>
              </div>
              <button
                onClick={async () => {
                  const cartSync = await syncCartBeforeCheckout();
                  if (cartSync.ok) nextStep();
                }}
                disabled={syncingCart}
                className="w-full py-3 bg-gradient-to-r from-primary-600 to-emerald-600 text-white rounded-xl font-semibold hover:shadow-lg hover:shadow-primary-500/25 transition-all disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {syncingCart ? 'Checking Cart...' : 'Continue to Delivery →'}
              </button>
            </div>
          )}

          {/* ── Step 1: Delivery Details ── */}
          {step === 1 && (
            <div className="bg-white rounded-2xl border border-surface-200 p-6 space-y-4">
              <h2 className="text-lg font-bold text-surface-800">Delivery Details</h2>
              <p className="text-surface-400 text-sm">Where should we deliver your order?</p>
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-surface-600 mb-1">Delivery Address *</label>
                  <textarea
                    rows={3}
                    value={delivery.deliveryAddress}
                    onChange={(e) => setDelivery({ ...delivery, deliveryAddress: e.target.value })}
                    placeholder="Full address including city, area, street, house number..."
                    className="w-full px-4 py-2.5 border border-surface-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-400 focus:border-transparent resize-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-surface-600 mb-1">Apartment, Suite, Floor (Optional)</label>
                  <input
                    type="text"
                    value={delivery.deliveryAddressLine2}
                    onChange={(e) => setDelivery({ ...delivery, deliveryAddressLine2: e.target.value })}
                    placeholder="Apartment 4B, floor 2, building name..."
                    className="w-full px-4 py-2.5 border border-surface-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-400 focus:border-transparent"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-surface-600 mb-1">Phone Number *</label>
                    <input
                      type="tel"
                      value={delivery.phone}
                      onChange={(e) => setDelivery({ ...delivery, phone: e.target.value })}
                      placeholder="+92 300 1234567"
                      className="w-full px-4 py-2.5 border border-surface-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-400 focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-surface-600 mb-1">Email Address</label>
                    <input
                      type="email"
                      value={delivery.email}
                      onChange={(e) => setDelivery({ ...delivery, email: e.target.value })}
                      placeholder="your@email.com"
                      className="w-full px-4 py-2.5 border border-surface-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-400 focus:border-transparent"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-surface-600 mb-1">Additional Comments</label>
                  <textarea
                    rows={2}
                    value={delivery.comments}
                    onChange={(e) => setDelivery({ ...delivery, comments: e.target.value })}
                    placeholder="Any special instructions, preferred delivery time, etc."
                    className="w-full px-4 py-2.5 border border-surface-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-400 focus:border-transparent resize-none"
                  />
                </div>
              </div>
              <div className="flex gap-3">
                <button onClick={prevStep} className="flex-1 py-3 bg-surface-100 text-surface-700 rounded-xl font-semibold hover:bg-surface-200 transition-colors">
                  ← Back
                </button>
                <button
                  onClick={() => {
                    if (!delivery.deliveryAddress || !delivery.phone) {
                      toast.error('Please fill in address and phone number');
                      return;
                    }
                    nextStep();
                  }}
                  className="flex-1 py-3 bg-gradient-to-r from-primary-600 to-emerald-600 text-white rounded-xl font-semibold hover:shadow-lg hover:shadow-primary-500/25 transition-all"
                >
                  Continue to Payment →
                </button>
              </div>
            </div>
          )}

          {/* ── Step 2: Payment ── */}
          {step === 2 && (
            <div className="bg-white rounded-2xl border border-surface-200 p-6 space-y-5">
              <h2 className="text-lg font-bold text-surface-800">Payment Method</h2>
              <p className="text-surface-400 text-sm">Choose Cash on Delivery or submit a manual bank transfer reference for admin verification.</p>

              <div className="space-y-3">
                <label
                  className={`flex items-start gap-4 p-4 rounded-xl border-2 cursor-pointer transition-all ${
                    paymentMethod === 'cod' ? 'border-primary-400 bg-primary-50/50 shadow-sm' : 'border-surface-200 hover:border-surface-300'
                  }`}
                >
                  <input
                    type="radio"
                    name="payment"
                    value="cod"
                    checked={paymentMethod === 'cod'}
                    onChange={() => setPaymentMethod('cod')}
                    className="mt-1 accent-primary-600"
                  />
                  <div className="flex-1">
                    <p className="text-sm font-bold text-surface-800">💵 Cash on Delivery</p>
                    <p className="text-xs text-surface-500 mt-1">Pay when your order is delivered to your doorstep. No advance payment needed.</p>
                    {paymentMethod === 'cod' && (
                      <div className="mt-3 p-3 bg-emerald-50 rounded-lg border border-emerald-200">
                        <p className="text-[11px] text-emerald-700 font-medium">
                          No extra charges. Pay the exact amount shown at checkout when your order arrives.
                        </p>
                      </div>
                    )}
                  </div>
                </label>

                {bankTransferEnabled && (
                  <label
                    className={`flex items-start gap-4 p-4 rounded-xl border-2 cursor-pointer transition-all ${
                      paymentMethod === 'bank_transfer' ? 'border-primary-400 bg-primary-50/50 shadow-sm' : 'border-surface-200 hover:border-surface-300'
                    }`}
                  >
                    <input
                      type="radio"
                      name="payment"
                      value="bank_transfer"
                      checked={paymentMethod === 'bank_transfer'}
                      onChange={() => setPaymentMethod('bank_transfer')}
                      className="mt-1 accent-primary-600"
                    />
                    <div className="flex-1">
                      <p className="text-sm font-bold text-surface-800">Manual Bank Transfer</p>
                      <p className="text-xs text-surface-500 mt-1">
                        Transfer manually using the official bank details below, then add your reference. Admin will verify before marking it paid.
                      </p>
                      {paymentMethod === 'bank_transfer' && (
                        <div className="mt-3 space-y-3">
                          <div className="p-3 bg-amber-50 rounded-lg border border-amber-200">
                            <p className="text-[11px] text-amber-700 font-medium">
                              {bankTransferSettings.safetyNote}
                            </p>
                          </div>
                          <div className="rounded-xl border border-surface-200 bg-surface-50 p-3">
                            <p className="text-xs font-bold text-surface-700 mb-2">Official Bank Details</p>
                            {paymentSettingsLoading ? (
                              <div className="flex items-center gap-2 py-2 text-xs text-surface-500">
                                <span className="w-3.5 h-3.5 border-2 border-primary-200 border-t-primary-600 rounded-full animate-spin" />
                                {t('Loading official bank details...')}
                              </div>
                            ) : bankDetailRows.length > 0 ? (
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                {bankDetailRows.map(([label, value]) => (
                                  <div key={label} className="rounded-lg bg-white border border-surface-100 px-3 py-2">
                                    <p className="text-[10px] uppercase tracking-wide text-surface-400 font-semibold">{label}</p>
                                    <p className="text-xs font-bold text-surface-800 break-words mt-0.5">{value}</p>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <p className="text-xs text-surface-500">Please contact official support for bank details before sending payment.</p>
                            )}
                            <p className="text-xs text-surface-500 mt-3 leading-relaxed">{bankTransferSettings.instructions}</p>
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-surface-600 mb-1">Transfer Reference</label>
                            <input
                              value={bankPayment.reference}
                              onChange={(e) => setBankPayment((prev) => ({ ...prev, reference: e.target.value }))}
                              maxLength={120}
                              placeholder="Receipt number, transaction ID, or sender account title"
                              className="w-full px-4 py-2.5 border border-surface-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-400 focus:border-transparent"
                            />
                          </div>
                          <div className="rounded-xl border border-surface-200 bg-white p-3">
                            <label className="block text-xs font-semibold text-surface-600 mb-1">Upload Receipt</label>
                            <input
                              type="file"
                              accept=".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf"
                              onChange={handleReceiptFile}
                              className="block w-full text-xs text-surface-600 file:mr-3 file:px-3 file:py-2 file:rounded-lg file:border-0 file:bg-primary-50 file:text-primary-700 file:font-semibold"
                            />
                            <div className="mt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                              <p className="text-[11px] text-surface-400">JPG, PNG, WEBP, or PDF. Maximum {MAX_RECEIPT_SIZE_LABEL}.</p>
                              {bankPayment.receiptFile && (
                                <p className="text-[11px] font-semibold text-emerald-700 break-all">
                                  {bankPayment.receiptFile.name}
                                </p>
                              )}
                            </div>
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-surface-600 mb-1">Payment Note</label>
                            <textarea
                              rows={2}
                              value={bankPayment.note}
                              onChange={(e) => setBankPayment((prev) => ({ ...prev, note: e.target.value }))}
                              maxLength={300}
                              placeholder="Optional note for admin verification"
                              className="w-full px-4 py-2.5 border border-surface-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-400 focus:border-transparent resize-none"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  </label>
                )}
              </div>

              {/* Order Total */}
              <div className="bg-gradient-to-r from-primary-50 to-emerald-50 rounded-xl p-4 border border-primary-200/50">
                <div className="flex justify-between items-center">
                  <span className="text-sm font-semibold text-surface-700">Order Total</span>
                  <span className="text-2xl font-bold bg-gradient-to-r from-primary-600 to-emerald-600 bg-clip-text text-transparent">
                    {formatCurrency(total)}
                  </span>
                </div>
              </div>

              <div className="flex gap-3">
                <button onClick={prevStep} className="flex-1 py-3 bg-surface-100 text-surface-700 rounded-xl font-semibold hover:bg-surface-200 transition-colors">
                  ← Back
                </button>
                <button
                  onClick={handlePaymentContinue}
                  className="flex-1 py-3 bg-gradient-to-r from-primary-600 to-emerald-600 text-white rounded-xl font-semibold hover:shadow-lg hover:shadow-primary-500/25 transition-all"
                >
                  Review Order →
                </button>
              </div>
            </div>
          )}

          {/* ── Step 3: Order Summary / Review (NEW) ── */}
          {step === 3 && (
            <div className="bg-white rounded-2xl border border-surface-200 overflow-hidden shadow-sm">
              {/* Header */}
              <div className="bg-gradient-to-r from-primary-600 to-emerald-600 p-5 text-white">
                <h2 className="text-lg font-bold">📋 Review Your Order</h2>
                <p className="text-white/70 text-sm mt-0.5">Please review all details before placing your order</p>
              </div>

              <div className="p-6 space-y-5">

                {/* Customer Info */}
                <div className="p-4 rounded-xl bg-surface-50 border border-surface-200">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-sm font-bold text-surface-700 flex items-center gap-2">
                      <span>👤</span> Customer Information
                    </h3>
                    <button onClick={() => goToStep(1)} className="text-[11px] text-primary-600 font-semibold hover:text-primary-700">Edit</button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
                    <div>
                      <p className="text-xs text-surface-400">Name</p>
                      <p className="font-medium text-surface-700">{user?.name || 'Guest'}</p>
                    </div>
                    <div>
                      <p className="text-xs text-surface-400">Email</p>
                      <p className="font-medium text-surface-700">{delivery.email || user?.email || '—'}</p>
                    </div>
                    <div>
                      <p className="text-xs text-surface-400">Phone</p>
                      <p className="font-medium text-surface-700">{delivery.phone || '—'}</p>
                    </div>
                  </div>
                </div>

                {/* Delivery Info */}
                <div className="p-4 rounded-xl bg-surface-50 border border-surface-200">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-sm font-bold text-surface-700 flex items-center gap-2">
                      <span>🚚</span> Delivery Address
                    </h3>
                    <button onClick={() => goToStep(1)} className="text-[11px] text-primary-600 font-semibold hover:text-primary-700">Edit</button>
                  </div>
                  <p className="text-sm text-surface-700">{delivery.deliveryAddress || '—'}</p>
                  {delivery.deliveryAddressLine2 && (
                    <p className="text-sm text-surface-600 mt-1">{delivery.deliveryAddressLine2}</p>
                  )}
                  {delivery.comments && (
                    <p className="text-xs text-surface-400 mt-2 italic">Note: {delivery.comments}</p>
                  )}
                </div>

                {/* Payment Method */}
                <div className="p-4 rounded-xl bg-surface-50 border border-surface-200">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-sm font-bold text-surface-700 flex items-center gap-2">
                      <span>💳</span> Payment Method
                    </h3>
                    <button onClick={() => goToStep(2)} className="text-[11px] text-primary-600 font-semibold hover:text-primary-700">Edit</button>
                  </div>
                  <p className="text-sm font-semibold text-surface-700">{getPaymentLabel()}</p>
                  {paymentMethod === 'bank_transfer' && (
                    <div className="mt-2 space-y-1">
                      <p className="text-xs text-amber-600">Payment will remain pending until admin verification.</p>
                      {bankPayment.reference && (
                        <p className="text-xs text-surface-500">Reference: {bankPayment.reference}</p>
                      )}
                      {bankPayment.receiptFile && (
                        <p className="text-xs text-emerald-700">Receipt: {bankPayment.receiptFile.name}</p>
                      )}
                    </div>
                  )}
                </div>

                {/* Order Items */}
                <div className="p-4 rounded-xl bg-surface-50 border border-surface-200">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-sm font-bold text-surface-700 flex items-center gap-2">
                      <span>🛒</span> Order Items ({items.length})
                    </h3>
                    <button onClick={() => goToStep(0)} className="text-[11px] text-primary-600 font-semibold hover:text-primary-700">Edit</button>
                  </div>
                  <div className="divide-y divide-surface-200">
                    {items.map((item) => {
                      const displayItem = localizeProduct(item);
                      return (
                      <div key={item._id} className="flex items-center justify-between py-2.5">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary-100 to-emerald-100 flex items-center justify-center text-sm">
                            {item.category === 'milk' ? '🥛' : item.category === 'ghee' ? '🧈' : '📦'}
                          </div>
                          <div>
                            <p className="text-sm font-medium text-surface-700">{displayItem.name}</p>
                            <p className="text-[11px] text-surface-400">{formatCurrency(item.price)} × {item.qty}</p>
                          </div>
                        </div>
                        <p className="text-sm font-bold text-surface-800">{formatCurrency(item.price * item.qty)}</p>
                      </div>
                    )})}
                  </div>
                </div>

                {/* Price Breakdown */}
                <div className="border-t border-surface-200 pt-4">
                  <div className="flex justify-between text-sm mb-2">
                    <span className="text-surface-500">{t('Subtotal')} ({items.length} {t(items.length === 1 ? 'item' : 'items')})</span>
                    <span className="font-semibold text-surface-700">{formatCurrency(total)}</span>
                  </div>
                  <div className="flex justify-between text-sm mb-2">
                    <span className="text-surface-500">Delivery Fee</span>
                    <span className="text-emerald-600 font-semibold">Free</span>
                  </div>
                  <div className="flex justify-between items-center pt-3 border-t border-surface-200">
                    <span className="text-lg font-bold text-surface-800">Total Amount</span>
                    <span className="text-2xl font-bold bg-gradient-to-r from-primary-600 to-emerald-600 bg-clip-text text-transparent">
                      {formatCurrency(total)}
                    </span>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex gap-3 pt-2">
                  <button onClick={prevStep} className="flex-1 py-3 bg-surface-100 text-surface-700 rounded-xl font-semibold hover:bg-surface-200 transition-colors">
                    ← Back
                  </button>
                  <button
                    onClick={handlePlaceOrder}
                    disabled={saving || syncingCart}
                    className="flex-1 py-3.5 bg-gradient-to-r from-primary-600 to-emerald-600 text-white rounded-xl font-bold hover:shadow-lg hover:shadow-primary-500/25 transition-all disabled:opacity-60 disabled:cursor-not-allowed text-base"
                  >
                    {saving || syncingCart ? (
                      <span className="flex items-center justify-center gap-2">
                        <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                        {syncingCart ? 'Checking Cart...' : 'Placing Order...'}
                      </span>
                    ) : '✓ Place Order Now'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ── Step 4: Confirmation ── */}
          {step === 4 && (
            <div className="space-y-4">
              {/* Success Card */}
              <div className="bg-white rounded-2xl border border-surface-200 p-8 text-center space-y-5 relative overflow-hidden">
                {/* Celebration dots */}
                {[...Array(12)].map((_, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, scale: 0, y: 0 }}
                    animate={{ opacity: [0, 1, 0], scale: [0, 1.2, 0.8], y: [-20, -60 - Math.random() * 40], x: (Math.random() - 0.5) * 120 }}
                    transition={{ duration: 1.2, delay: 0.1 + i * 0.08, ease: 'easeOut' }}
                    className={`absolute top-1/3 left-1/2 w-2.5 h-2.5 rounded-full ${['bg-primary-400', 'bg-emerald-400', 'bg-amber-400', 'bg-teal-400'][i % 4]}`}
                  />
                ))}
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                  className="w-20 h-20 mx-auto rounded-full bg-gradient-to-br from-primary-400 to-emerald-500 flex items-center justify-center shadow-lg shadow-primary-500/25"
                >
                  <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }} className="text-3xl text-white font-bold">✓</motion.span>
                </motion.div>
                <h2 className="text-2xl font-bold text-surface-800">Order Placed Successfully!</h2>
                <p className="text-surface-500">
                  {t('Your order')} {orderId && <span className="font-mono text-primary-600 font-semibold">#{orderId.toString().slice(-6)}</span>} {t('has been placed.')}
                  You'll receive a notification and email confirmation shortly.
                </p>
                <div className="bg-gradient-to-r from-primary-50 to-emerald-50 rounded-xl p-4 border border-primary-200/50 inline-block">
                  <p className="text-sm text-surface-600">
                    {t('Payment:')} <span className="font-bold text-surface-800">{t(getPaymentLabel())}</span>
                  </p>
                  {paymentMethod === 'bank_transfer' && (
                    <p className="text-xs text-amber-600 mt-1">
                      Your receipt was submitted for admin verification before the order is marked paid.
                    </p>
                  )}
                </div>
              </div>

              {/* Navigation Buttons */}
              <div className="flex justify-center gap-3 pt-2">
                <Link
                  to={localizePath('/orders/history')}
                  className="px-6 py-2.5 bg-gradient-to-r from-primary-600 to-emerald-600 text-white rounded-xl font-semibold hover:shadow-lg transition-all"
                >
                  View My Orders
                </Link>
                <Link
                  to={localizePath('/shop')}
                  className="px-6 py-2.5 bg-surface-100 text-surface-700 rounded-xl font-semibold hover:bg-surface-200 transition-colors"
                >
                  Continue Shopping
                </Link>
              </div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
};

export default PlaceOrder;

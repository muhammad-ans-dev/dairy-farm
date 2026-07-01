/**
 * OrderDetail - customer/admin order tracking detail page.
 */
import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import orderService from '../../services/orderService';
import paymentService from '../../services/paymentService';
import { useRoutePrefix } from '../../hooks/useRoutePrefix';
import { downloadOrderInvoice } from '../../utils/invoiceExport';
import { formatCurrency, formatDate, formatDateTime } from '../../utils/helpers';
import { getLocalizedOrderItemName } from '../../i18n/translations';

const MAX_RECEIPT_SIZE = 2 * 1024 * 1024;
const MAX_RECEIPT_SIZE_LABEL = '2 MB';
const ALLOWED_RECEIPT_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];

const orderStatusConfig = {
  pending: { label: 'Pending', color: 'bg-amber-100 text-amber-700 border-amber-200' },
  confirmed: { label: 'Confirmed', color: 'bg-blue-100 text-blue-700 border-blue-200' },
  processing: { label: 'Preparing', color: 'bg-purple-100 text-purple-700 border-purple-200' },
  shipped: { label: 'In Transit', color: 'bg-indigo-100 text-indigo-700 border-indigo-200' },
  delivered: { label: 'Delivered', color: 'bg-emerald-100 text-emerald-700 border-emerald-200' },
  cancelled: { label: 'Cancelled', color: 'bg-red-100 text-red-700 border-red-200' },
};

const deliveryStatusConfig = {
  pending: { label: 'Delivery Pending', color: 'bg-amber-100 text-amber-700 border-amber-200' },
  assigned: { label: 'Rider Assigned', color: 'bg-sky-100 text-sky-700 border-sky-200' },
  picked_up: { label: 'Picked Up', color: 'bg-indigo-100 text-indigo-700 border-indigo-200' },
  dispatched: { label: 'Dispatched', color: 'bg-indigo-100 text-indigo-700 border-indigo-200' },
  in_transit: { label: 'In Transit', color: 'bg-blue-100 text-blue-700 border-blue-200' },
  delivered: { label: 'Delivered', color: 'bg-emerald-100 text-emerald-700 border-emerald-200' },
  failed: { label: 'Failed Attempt', color: 'bg-orange-100 text-orange-700 border-orange-200' },
  canceled: { label: 'Canceled', color: 'bg-red-100 text-red-700 border-red-200' },
};

const paymentStatusConfig = {
  pending: { label: 'Payment Pending', color: 'bg-amber-50 text-amber-700 border-amber-200' },
  paid: { label: 'Paid', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  failed: { label: 'Payment Failed', color: 'bg-red-50 text-red-700 border-red-200' },
  refunded: { label: 'Refunded', color: 'bg-sky-50 text-sky-700 border-sky-200' },
};

const paymentMethodLabels = {
  cod: 'Cash on Delivery',
  online: 'Online Payment',
  bank_transfer: 'Bank Transfer',
};

const completedOrderStatuses = {
  pending: ['pending', 'confirmed', 'processing', 'shipped', 'delivered'],
  confirmed: ['confirmed', 'processing', 'shipped', 'delivered'],
  processing: ['processing', 'shipped', 'delivered'],
  shipped: ['shipped', 'delivered'],
  delivered: ['delivered'],
};

const completedDeliveryStatuses = {
  assigned: ['assigned', 'picked_up', 'dispatched', 'in_transit', 'delivered'],
  inTransit: ['in_transit', 'delivered'],
  delivered: ['delivered'],
};

const getPaymentLabel = (method) => paymentMethodLabels[method] || method || 'Cash on Delivery';
const getReceiptUrl = (receipt) => receipt?.secureUrl || receipt?.url || receipt?.dataUrl || '';

const isOrderAt = (orderStatus, step) =>
  completedOrderStatuses[step]?.includes(orderStatus) || false;

const isDeliveryAt = (deliveryStatus, step) =>
  completedDeliveryStatuses[step]?.includes(deliveryStatus) || false;

const getTimeline = (order) => {
  const delivery = order.delivery || {};
  const orderStatus = order.status || 'pending';
  const deliveryStatus = delivery.status || 'pending';
  const hasRider = Boolean(delivery.riderName || delivery.deliveredBy);

  return [
    {
      key: 'placed',
      title: 'Order Placed',
      description: 'We received your order and created delivery tracking.',
      complete: true,
      date: order.date || order.createdAt,
    },
    {
      key: 'confirmed',
      title: 'Order Confirmed',
      description: 'The farm team confirmed your order.',
      complete: isOrderAt(orderStatus, 'confirmed'),
      date: isOrderAt(orderStatus, 'confirmed') ? order.updatedAt : null,
    },
    {
      key: 'preparing',
      title: 'Preparing',
      description: 'Your fresh dairy items are being prepared for dispatch.',
      complete: isOrderAt(orderStatus, 'processing') || isDeliveryAt(deliveryStatus, 'assigned'),
      date: isOrderAt(orderStatus, 'processing') ? order.updatedAt : null,
    },
    {
      key: 'rider',
      title: 'Rider Assigned',
      description: hasRider ? `${delivery.riderName || delivery.deliveredBy} is assigned to this delivery.` : 'Rider assignment will appear here.',
      complete: hasRider || isDeliveryAt(deliveryStatus, 'assigned'),
      date: delivery.assignedAt,
    },
    {
      key: 'transit',
      title: 'In Transit',
      description: 'Your order is on the way.',
      complete: isOrderAt(orderStatus, 'shipped') || isDeliveryAt(deliveryStatus, 'inTransit'),
      date: delivery.inTransitAt || delivery.dispatchedAt,
    },
    {
      key: 'delivered',
      title: 'Delivered',
      description: 'Order completed and delivered to the customer.',
      complete: isOrderAt(orderStatus, 'delivered') || isDeliveryAt(deliveryStatus, 'delivered'),
      date: delivery.deliveredAt || delivery.deliveryDate,
    },
  ];
};

const Badge = ({ config }) => (
  <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold border ${config.color}`}>
    {config.label}
  </span>
);

const Timeline = ({ steps, isCanceled, isFailed }) => {
  const firstIncompleteIndex = steps.findIndex((step) => !step.complete);

  return (
    <div className="bg-white rounded-xl border border-surface-200 p-5 shadow-sm">
      <div className="flex items-center justify-between gap-3 mb-5">
        <div>
          <h2 className="text-lg font-bold text-surface-800">Order Tracking</h2>
          <p className="text-sm text-surface-500">Full delivery timeline from order placement to delivery.</p>
        </div>
        {(isCanceled || isFailed) && (
          <span className="px-3 py-1 rounded-full text-xs font-semibold bg-red-50 text-red-700 border border-red-200">
            Attention Needed
          </span>
        )}
      </div>

      <div className="space-y-0">
        {steps.map((step, index) => {
          const isCurrent = !step.complete && index === firstIncompleteIndex && !isCanceled && !isFailed;
          return (
            <div key={step.key} className="relative flex gap-4 pb-6 last:pb-0">
              {index < steps.length - 1 && (
                <div className={`absolute left-[15px] top-8 w-0.5 h-[calc(100%-2rem)] ${step.complete ? 'bg-primary-400' : 'bg-surface-200'}`} />
              )}
              <div className={`relative z-10 w-8 h-8 rounded-full flex items-center justify-center border-2 text-xs font-bold ${
                step.complete
                  ? 'bg-primary-600 border-primary-600 text-white'
                  : isCurrent
                    ? 'bg-white border-primary-500 text-primary-700 ring-4 ring-primary-100'
                    : 'bg-white border-surface-200 text-surface-400'
              }`}>
                {step.complete ? 'OK' : index + 1}
              </div>
              <div className={`flex-1 rounded-xl border p-4 ${
                step.complete
                  ? 'border-primary-100 bg-primary-50/40'
                  : isCurrent
                    ? 'border-primary-200 bg-white shadow-sm'
                    : 'border-surface-100 bg-surface-50'
              }`}>
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
                  <h3 className="text-sm font-bold text-surface-800">{step.title}</h3>
                  <span className="text-xs text-surface-400">
                    {step.date ? formatDateTime(step.date) : step.complete ? 'Updated' : 'Pending'}
                  </span>
                </div>
                <p className="text-sm text-surface-500 mt-1">{step.description}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

const DetailItem = ({ label, value }) => (
  <div className="rounded-xl bg-surface-50 border border-surface-100 px-4 py-3">
    <p className="text-xs text-surface-400">{label}</p>
    <p className="text-sm font-semibold text-surface-800 mt-1 break-words">{value || 'Not set'}</p>
  </div>
);

const readFileAsDataUrl = (file) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(reader.result);
  reader.onerror = reject;
  reader.readAsDataURL(file);
});

const OrderDetail = () => {
  const { id } = useParams();
  const location = useLocation();
  const prefix = useRoutePrefix();
  const [order, setOrder] = useState(null);
  const [payment, setPayment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [receiptUploading, setReceiptUploading] = useState(false);
  const [receiptForm, setReceiptForm] = useState({ file: null, reference: '', note: '' });
  const isAdminRoute = prefix === '/admin';
  const backTo = location.state?.backTo || `${prefix}/orders/history`;
  const backLabel = location.state?.backLabel || (isAdminRoute ? 'Back to Orders' : 'Back to My Orders');

  useEffect(() => {
    let isMounted = true;

    const loadOrder = async () => {
      setLoading(true);
      setError('');
      try {
        const data = await orderService.getById(id);
        if (!isMounted) return;
        setOrder(data);
        try {
          const linkedPayment = await paymentService.getByOrder(data._id);
          if (isMounted) {
            setPayment(linkedPayment);
          }
        } catch {
          if (isMounted) setPayment(null);
        }
      } catch (err) {
        if (isMounted) setError(err.response?.data?.message || 'Failed to load order details');
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    loadOrder();

    return () => {
      isMounted = false;
    };
  }, [id]);

  const timeline = useMemo(() => (order ? getTimeline(order) : []), [order]);
  const delivery = order?.delivery || {};
  const orderStatus = orderStatusConfig[order?.status] || orderStatusConfig.pending;
  const deliveryStatus = deliveryStatusConfig[delivery.status] || deliveryStatusConfig.pending;
  const paymentStatus = paymentStatusConfig[order?.paymentStatus] || paymentStatusConfig.pending;
  const isCanceled = order?.status === 'cancelled' || delivery.status === 'canceled';
  const isFailed = delivery.status === 'failed';
  const riderName = delivery.riderName || delivery.deliveredBy;
  const receiptUrl = getReceiptUrl(payment?.receipt);
  const canUploadReceipt = !isAdminRoute
    && payment?.method === 'bank_transfer'
    && !['completed', 'refunded'].includes(payment?.status);

  const handleInvoiceDownload = () => {
    if (!order) return;
    downloadOrderInvoice(order);
    toast.success(order.paymentStatus === 'paid' ? 'Receipt downloaded' : 'Invoice downloaded');
  };

  const handleReceiptFile = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!ALLOWED_RECEIPT_TYPES.includes(file.type)) {
      toast.error('Receipt must be a JPG, PNG, WEBP, or PDF file');
      event.target.value = '';
      return;
    }
    if (file.size > MAX_RECEIPT_SIZE) {
      toast.error(`Receipt file must be ${MAX_RECEIPT_SIZE_LABEL} or smaller`);
      event.target.value = '';
      return;
    }
    setReceiptForm((prev) => ({ ...prev, file }));
  };

  const handleReceiptUpload = async (event) => {
    event.preventDefault();
    if (!payment?._id || !receiptForm.file) {
      toast.error('Please choose a receipt file');
      return;
    }
    setReceiptUploading(true);
    try {
      const dataUrl = await readFileAsDataUrl(receiptForm.file);
      const updated = await paymentService.uploadReceipt(payment._id, {
        fileName: receiptForm.file.name,
        mimeType: receiptForm.file.type,
        size: receiptForm.file.size,
        dataUrl,
        transactionRef: receiptForm.reference || payment.transactionRef || '',
        note: receiptForm.note,
      });
      setPayment(updated);
      setOrder((prev) => prev ? { ...prev, paymentStatus: 'pending' } : prev);
      setReceiptForm({ file: null, reference: '', note: '' });
      toast.success('Receipt uploaded for admin verification');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not upload receipt');
    } finally {
      setReceiptUploading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[420px]">
        <div className="w-10 h-10 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin" />
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="max-w-2xl mx-auto pt-28 pb-12 px-4 text-center">
        <div className="bg-white rounded-xl border border-surface-200 p-8 shadow-sm">
          <h1 className="text-xl font-bold text-surface-800">Order not available</h1>
          <p className="text-sm text-surface-500 mt-2">{error || 'This order could not be loaded.'}</p>
          <Link to={backTo} className="inline-flex mt-5 px-5 py-2.5 rounded-xl bg-primary-600 text-white text-sm font-semibold">
            {backLabel}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto pt-28 pb-12 px-4 sm:px-6 lg:px-8 space-y-6 animate-fade-in-up">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <Link to={backTo} className="text-sm text-primary-700 font-semibold hover:text-primary-800">
            {backLabel}
          </Link>
          <h1 className="text-2xl font-bold text-surface-800 mt-2">
            {isAdminRoute ? 'Order Details' : 'Track Order'} <span className="font-mono text-surface-400">#{order._id?.slice(-8)}</span>
          </h1>
          <p className="text-sm text-surface-500 mt-1">
            Placed on {formatDateTime(order.date || order.createdAt)}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Badge config={orderStatus} />
          <Badge config={deliveryStatus} />
          <Badge config={paymentStatus} />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-6">
        <div className="space-y-6">
          <Timeline steps={timeline} isCanceled={isCanceled} isFailed={isFailed} />

          <div className="bg-white rounded-xl border border-surface-200 p-5 shadow-sm">
            <h2 className="text-lg font-bold text-surface-800">Items</h2>
            <div className="mt-4 divide-y divide-surface-100">
              {(order.items || []).map((item, index) => {
                const qty = item.qty || item.quantity || 1;
                const price = item.price || 0;
                return (
                  <div key={`${item.product || item.name}-${index}`} className="py-3 flex items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-semibold text-surface-800">
                        {getLocalizedOrderItemName(item, document.documentElement.lang)}
                      </p>
                      <p className="text-xs text-surface-400">{formatCurrency(price)} x {qty}</p>
                    </div>
                    <p className="text-sm font-bold text-surface-800">{formatCurrency(price * qty)}</p>
                  </div>
                );
              })}
            </div>
            <div className="pt-4 mt-2 border-t border-surface-200 flex items-center justify-between">
              <span className="text-sm font-semibold text-surface-600">Order Total</span>
              <span className="text-xl font-bold text-primary-700">{formatCurrency(order.total || 0)}</span>
            </div>
          </div>
        </div>

        <aside className="space-y-4">
          <div className="bg-white rounded-xl border border-surface-200 p-5 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-surface-800">Payment</h2>
                <p className="text-sm text-surface-500 mt-1">{getPaymentLabel(order.paymentMethod)}</p>
              </div>
              <Badge config={paymentStatus} />
            </div>
            <button
              onClick={handleInvoiceDownload}
              className="mt-4 w-full px-4 py-3 rounded-xl bg-gradient-to-r from-primary-600 to-emerald-600 text-white text-sm font-bold shadow-sm hover:shadow-md transition-all"
            >
              Download {order.paymentStatus === 'paid' ? 'Receipt' : 'Invoice'} PDF
            </button>
            <p className="text-xs text-surface-400 mt-2">
              Includes items, payment status, delivery address, and rider details.
            </p>
            {receiptUrl && (
              <div className="mt-4 rounded-xl border border-emerald-100 bg-emerald-50 p-3">
                <p className="text-xs font-bold text-emerald-700">Receipt submitted</p>
                <p className="text-xs text-surface-500 mt-1">
                  {payment.receipt.fileName} uploaded {payment.receipt.uploadedAt ? formatDateTime(payment.receipt.uploadedAt) : ''}
                </p>
                <a
                  href={receiptUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex mt-2 text-xs font-semibold text-primary-700 hover:text-primary-800"
                >
                  View receipt
                </a>
              </div>
            )}
            {canUploadReceipt && (
              <form onSubmit={handleReceiptUpload} className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 space-y-3">
                <div>
                  <p className="text-xs font-bold text-amber-700">Upload bank transfer receipt</p>
                  <p className="text-[11px] text-amber-700/80 mt-1">JPG, PNG, WEBP, or PDF. Maximum {MAX_RECEIPT_SIZE_LABEL}.</p>
                </div>
                <input
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf"
                  onChange={handleReceiptFile}
                  className="block w-full text-xs text-surface-600 file:mr-3 file:px-3 file:py-2 file:rounded-lg file:border-0 file:bg-white file:text-primary-700 file:font-semibold"
                />
                <input
                  value={receiptForm.reference}
                  onChange={(event) => setReceiptForm((prev) => ({ ...prev, reference: event.target.value }))}
                  maxLength={120}
                  placeholder={payment?.transactionRef || 'Transaction reference'}
                  className="w-full px-3 py-2 rounded-lg border border-amber-200 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-primary-500/20"
                />
                <textarea
                  value={receiptForm.note}
                  onChange={(event) => setReceiptForm((prev) => ({ ...prev, note: event.target.value }))}
                  maxLength={300}
                  rows={2}
                  placeholder="Optional note for admin"
                  className="w-full px-3 py-2 rounded-lg border border-amber-200 bg-white text-xs resize-none focus:outline-none focus:ring-2 focus:ring-primary-500/20"
                />
                <button
                  type="submit"
                  disabled={receiptUploading}
                  className="w-full px-3 py-2 rounded-lg bg-primary-600 text-white text-xs font-bold hover:bg-primary-700 disabled:opacity-60"
                >
                  {receiptUploading ? 'Uploading...' : receiptUrl ? 'Replace Receipt' : 'Submit Receipt'}
                </button>
              </form>
            )}
          </div>

          <div className="bg-white rounded-xl border border-surface-200 p-5 shadow-sm">
            <h2 className="text-lg font-bold text-surface-800">Rider Details</h2>
            <div className="grid grid-cols-1 gap-3 mt-4">
              <DetailItem label="Rider Name" value={riderName} />
              <DetailItem label="Rider Phone" value={delivery.riderPhone} />
              <DetailItem label="Vehicle" value={delivery.vehicleNumber} />
              <DetailItem label="ETA" value={delivery.estimatedDelivery ? formatDate(delivery.estimatedDelivery) : ''} />
            </div>
          </div>

          <div className="bg-white rounded-xl border border-surface-200 p-5 shadow-sm">
            <h2 className="text-lg font-bold text-surface-800">Delivery Address</h2>
            <div className="grid grid-cols-1 gap-3 mt-4">
              <DetailItem label="Address" value={order.deliveryAddress || delivery.address} />
              {(order.deliveryAddressLine2 || delivery.addressLine2) && (
                <DetailItem label="Apartment / Suite" value={order.deliveryAddressLine2 || delivery.addressLine2} />
              )}
              <DetailItem label="Phone" value={order.phone || delivery.phone} />
              <DetailItem label="Email" value={order.email || delivery.email || order.customerId?.email} />
            </div>
            {delivery.trackingNotes && (
              <div className="mt-3 rounded-xl bg-primary-50 border border-primary-100 px-4 py-3">
                <p className="text-xs text-primary-700 font-semibold">Tracking Notes</p>
                <p className="text-sm text-surface-700 mt-1">{delivery.trackingNotes}</p>
              </div>
            )}
            {delivery.failedReason && (
              <div className="mt-3 rounded-xl bg-orange-50 border border-orange-200 px-4 py-3">
                <p className="text-xs text-orange-700 font-semibold">Delivery Issue</p>
                <p className="text-sm text-orange-800 mt-1">{delivery.failedReason}</p>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
};

export default OrderDetail;

/**
 * OrderHistory - Role-aware order management
 * Owner/Manager: See all orders with status update actions.
 * Customer: See own order timeline, payment status, cart summary, and reorder actions.
 */
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'react-toastify';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import orderService from '../../services/orderService';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../hooks/useAuth';
import { useRoutePrefix } from '../../hooks/useRoutePrefix';
import { formatCurrency, formatDate, formatDateTime } from '../../utils/helpers';
import { getLocalizedOrderItemName } from '../../i18n/translations';

const statusFlow = ['pending', 'confirmed', 'processing', 'shipped', 'delivered'];
const statusConfig = {
  pending: { color: 'bg-amber-100 text-amber-700 border-amber-200', icon: '...', label: 'Pending' },
  confirmed: { color: 'bg-blue-100 text-blue-700 border-blue-200', icon: 'OK', label: 'Confirmed' },
  processing: { color: 'bg-purple-100 text-purple-700 border-purple-200', icon: '...', label: 'Processing' },
  shipped: { color: 'bg-indigo-100 text-indigo-700 border-indigo-200', icon: '>>', label: 'Shipped' },
  delivered: { color: 'bg-emerald-100 text-emerald-700 border-emerald-200', icon: 'OK', label: 'Delivered' },
  cancelled: { color: 'bg-red-100 text-red-700 border-red-200', icon: 'X', label: 'Cancelled' },
};

const deliveryStatusConfig = {
  pending: { color: 'bg-amber-100 text-amber-700 border-amber-200', icon: '...', label: 'Delivery Pending' },
  assigned: { color: 'bg-sky-100 text-sky-700 border-sky-200', icon: 'ID', label: 'Rider Assigned' },
  picked_up: { color: 'bg-indigo-100 text-indigo-700 border-indigo-200', icon: 'PKG', label: 'Picked Up' },
  dispatched: { color: 'bg-indigo-100 text-indigo-700 border-indigo-200', icon: 'PKG', label: 'Dispatched' },
  in_transit: { color: 'bg-blue-100 text-blue-700 border-blue-200', icon: '>>', label: 'In Transit' },
  delivered: { color: 'bg-emerald-100 text-emerald-700 border-emerald-200', icon: 'OK', label: 'Delivered' },
  failed: { color: 'bg-orange-100 text-orange-700 border-orange-200', icon: '!', label: 'Failed Attempt' },
  canceled: { color: 'bg-red-100 text-red-700 border-red-200', icon: 'X', label: 'Canceled' },
};

const paymentStatusConfig = {
  pending: { color: 'bg-amber-50 text-amber-700 border-amber-200', label: 'Payment Pending' },
  paid: { color: 'bg-emerald-50 text-emerald-700 border-emerald-200', label: 'Paid' },
  failed: { color: 'bg-red-50 text-red-700 border-red-200', label: 'Payment Failed' },
  refunded: { color: 'bg-sky-50 text-sky-700 border-sky-200', label: 'Refunded' },
};

const paymentMethodLabels = {
  cod: 'Cash on Delivery',
  online: 'Online Payment',
  bank_transfer: 'Bank Transfer',
};

const inactiveStatuses = ['delivered', 'cancelled'];

const getPaymentLabel = (method) => paymentMethodLabels[method] || method || 'Cash on Delivery';

const getProductIdFromOrderItem = (item) => {
  const id = item?.productId?._id || item?.productId;
  return id ? String(id) : '';
};

const getItemQty = (item) => Number(item?.qty || item?.quantity || 1);

const getLatestActiveOrder = (orders) =>
  orders.find((order) => !inactiveStatuses.includes(order.status));

const PaymentStatusBadge = ({ status }) => {
  const config = paymentStatusConfig[status] || paymentStatusConfig.pending;

  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${config.color}`}>
      {config.label}
    </span>
  );
};

const CustomerSummaryCards = ({ activeOrder, cartCount, cartTotal, prefix }) => {
  const delivery = activeOrder?.delivery;
  const deliveryConfig = deliveryStatusConfig[delivery?.status] || deliveryStatusConfig.pending;
  const riderName = delivery?.riderName || delivery?.deliveredBy;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <div className="bg-white rounded-xl border border-surface-200 p-4 shadow-sm">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-primary-600">Cart Summary</p>
            <h2 className="text-lg font-bold text-surface-800 mt-1">
              {cartCount > 0 ? `${cartCount} item${cartCount > 1 ? 's' : ''} ready` : 'Your cart is empty'}
            </h2>
            <p className="text-sm text-surface-500 mt-1">
              {cartCount > 0 ? `${formatCurrency(cartTotal)} in cart` : 'Fresh dairy products are available in the shop.'}
            </p>
          </div>
          <Link
            to={`${prefix}${cartCount > 0 ? '/checkout' : '/shop'}`}
            className="shrink-0 px-4 py-2 rounded-xl bg-gradient-to-r from-primary-600 to-emerald-600 text-white text-xs font-semibold shadow-sm hover:shadow-md transition-all"
          >
            {cartCount > 0 ? 'Checkout Now' : 'Shop Now'}
          </Link>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-surface-200 p-4 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-wider text-primary-600">Active Order</p>
        {activeOrder ? (
          <div className="mt-2 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="font-mono text-xs text-surface-400">#{activeOrder._id?.slice(-8)}</p>
                <p className="text-sm font-bold text-surface-800 mt-0.5">
                  {formatCurrency(activeOrder.total || 0)}
                </p>
              </div>
              <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium border ${deliveryConfig.color}`}>
                <span>{deliveryConfig.icon}</span>
                {deliveryConfig.label}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
              <div className="rounded-lg bg-surface-50 border border-surface-100 px-3 py-2">
                <p className="text-surface-400">Rider</p>
                <p className="font-semibold text-surface-700 truncate">{riderName || 'Not assigned'}</p>
              </div>
              <div className="rounded-lg bg-surface-50 border border-surface-100 px-3 py-2">
                <p className="text-surface-400">Phone</p>
                <p className="font-semibold text-surface-700 truncate">{delivery?.riderPhone || 'Not set'}</p>
              </div>
              <div className="rounded-lg bg-surface-50 border border-surface-100 px-3 py-2">
                <p className="text-surface-400">ETA</p>
                <p className="font-semibold text-surface-700 truncate">
                  {delivery?.estimatedDelivery ? formatDate(delivery.estimatedDelivery) : 'Not set'}
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-2 flex items-center justify-between gap-3">
            <p className="text-sm text-surface-500">No active order right now.</p>
            <Link to={`${prefix}/shop`} className="px-4 py-2 rounded-xl bg-surface-100 text-surface-700 text-xs font-semibold hover:bg-surface-200 transition-colors">
              Browse Products
            </Link>
          </div>
        )}
      </div>
    </div>
  );
};

const OrderHistory = () => {
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [actionOrderId, setActionOrderId] = useState(null);
  const [updating, setUpdating] = useState(null);
  const [deleteId, setDeleteId] = useState(null);
  const { user, adminUser } = useAuth();
  const { addItem, getItemCount, getTotal } = useCart();
  const prefix = useRoutePrefix();
  const isAdminRoute = prefix === '/admin';
  const currentRole = isAdminRoute ? adminUser?.role : user?.role;
  const isAdmin = isAdminRoute && (currentRole === 'owner' || currentRole === 'manager');
  const isCustomerView = !isAdminRoute;

  useEffect(() => {
    let isMounted = true;

    const fetchOrders = async () => {
      setLoading(true);
      try {
        const orderList = await orderService.getAll();
        if (!isMounted) return;
        setOrders(orderList);

        if (isCustomerView) {
          try {
            const availableProducts = await orderService.getProducts();
            if (isMounted) setProducts(availableProducts);
          } catch {
            if (isMounted) setProducts([]);
          }
        }
      } catch (e) {
        console.error(e);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchOrders();

    return () => {
      isMounted = false;
    };
  }, [isCustomerView]);

  const handleUpdateStatus = async (orderId, newStatus) => {
    setUpdating(orderId);
    try {
      const updatedOrder = await orderService.updateStatus(orderId, newStatus);
      setOrders((prev) => prev.map((o) => (o._id === orderId ? updatedOrder : o)));
      setActionOrderId(null);
    } catch (e) {
      toast.error(e.response?.data?.message || 'Failed to update status');
    } finally {
      setUpdating(null);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await orderService.delete(deleteId);
      setOrders((prev) => prev.filter((o) => o._id !== deleteId));
    } catch (e) {
      toast.error(e.response?.data?.message || 'Failed to delete order');
    } finally {
      setDeleteId(null);
    }
  };

  const handleReorder = (order) => {
    const productMap = new Map(products.map((product) => [String(product._id), product]));
    let addedQty = 0;
    let skippedItems = 0;

    (order.items || []).forEach((item) => {
      const productId = getProductIdFromOrderItem(item);
      const product = productMap.get(productId);

      if (!product) {
        skippedItems += 1;
        return;
      }

      const qty = Math.max(1, getItemQty(item));
      addItem(product, qty);
      addedQty += qty;
    });

    if (addedQty > 0) {
      toast.success(`${addedQty} item${addedQty > 1 ? 's' : ''} added to cart`);
    }

    if (skippedItems > 0) {
      toast.info(`${skippedItems} unavailable item${skippedItems > 1 ? 's were' : ' was'} skipped`);
    }

    if (addedQty === 0) {
      toast.error('These products are no longer available for reorder');
    }
  };

  const getNextStatuses = (currentStatus) => {
    const currentIdx = statusFlow.indexOf(currentStatus);
    if (currentIdx === -1 || currentStatus === 'delivered' || currentStatus === 'cancelled') return [];
    const next = statusFlow.slice(currentIdx + 1);
    return [...next, 'cancelled'];
  };

  const filtered = orders.filter((order) => {
    const matchesFilter = filter === 'all' || order.status === filter;
    const query = search.toLowerCase();
    const customerName = order.customer || order.customerId?.name || '';
    const matchesSearch = !search ||
      order._id?.toLowerCase().includes(query) ||
      customerName.toLowerCase().includes(query);
    return matchesFilter && matchesSearch;
  });

  const stats = {
    total: orders.length,
    pending: orders.filter((o) => o.status === 'pending').length,
    processing: orders.filter((o) => ['confirmed', 'processing'].includes(o.status)).length,
    shipped: orders.filter((o) => o.status === 'shipped').length,
    delivered: orders.filter((o) => o.status === 'delivered').length,
  };

  const activeOrder = getLatestActiveOrder(orders);
  const cartCount = getItemCount();
  const cartTotal = getTotal();
  const pageShellClass = isAdminRoute
    ? 'space-y-6 animate-fade-in-up'
    : 'max-w-5xl mx-auto pt-28 pb-12 px-4 sm:px-6 lg:px-8 space-y-6 animate-fade-in-up';

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="w-10 h-10 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className={pageShellClass}>
      <div>
        <h1 className="text-2xl font-bold text-surface-800 flex items-center gap-2">
          {isAdminRoute ? 'Order Management' : 'My Orders'}
        </h1>
        <p className="text-surface-500 text-sm mt-1">
          {isAdminRoute ? 'Manage customer orders and update delivery status' : 'Track your orders, payment status, and delivery details'}
        </p>
      </div>

      {isCustomerView && (
        <CustomerSummaryCards activeOrder={activeOrder} cartCount={cartCount} cartTotal={cartTotal} prefix={prefix} />
      )}

      {isAdminRoute && (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {[
            { label: 'Total', value: stats.total, icon: 'All', color: 'from-surface-500 to-surface-600' },
            { label: 'Pending', value: stats.pending, icon: '...', color: 'from-amber-500 to-amber-600' },
            { label: 'Processing', value: stats.processing, icon: '...', color: 'from-purple-500 to-purple-600' },
            { label: 'Shipped', value: stats.shipped, icon: '>>', color: 'from-indigo-500 to-indigo-600' },
            { label: 'Delivered', value: stats.delivered, icon: 'OK', color: 'from-emerald-500 to-emerald-600' },
          ].map((s) => (
            <div key={s.label} className="bg-white rounded-xl border border-surface-200 p-3 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-surface-500 font-medium">{s.label}</p>
                  <p className="text-xl font-bold text-surface-800 mt-0.5">{s.value}</p>
                </div>
                <div className={`w-9 h-9 rounded-lg bg-gradient-to-br ${s.color} flex items-center justify-center text-xs text-white font-semibold`}>
                  {s.icon}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="bg-white rounded-xl border border-surface-200 p-4 shadow-sm">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isAdminRoute ? 'Search by order ID or customer...' : 'Search by order ID...'}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-surface-200 bg-surface-50 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
            />
          </div>
          <div className="flex gap-2 flex-wrap">
            {['all', 'pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'].map((s) => (
              <button
                key={s}
                onClick={() => setFilter(s)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition-all ${
                  filter === s ? 'bg-primary-600 text-white shadow-sm' : 'bg-surface-100 text-surface-600 hover:bg-surface-200'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="bg-white rounded-xl border border-surface-200 p-12 text-center">
            <span className="text-5xl block mb-4">-</span>
            <h3 className="text-lg font-semibold text-surface-700 mb-1">No orders found</h3>
            <p className="text-surface-500 text-sm">{filter !== 'all' ? 'Try changing the filter' : 'Orders will appear here'}</p>
          </div>
        ) : (
          <AnimatePresence>
            {filtered.map((order, i) => {
              const config = statusConfig[order.status] || statusConfig.pending;
              const delivery = order.delivery;
              const deliveryConfig = deliveryStatusConfig[delivery?.status] || deliveryStatusConfig.pending;
              const riderName = delivery?.riderName || delivery?.deliveredBy;
              const nextStatuses = getNextStatuses(order.status);
              const isExpanded = actionOrderId === order._id;
              const canReorder = isCustomerView && order.status === 'delivered';

              return (
                <motion.div
                  key={order._id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.03 }}
                  className="bg-white rounded-xl border border-surface-200 shadow-sm overflow-hidden hover:shadow-md transition-shadow"
                >
                  <div className="p-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-start gap-4 flex-1">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-xs font-semibold ${config.color} border`}>
                          {config.icon}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono text-xs text-surface-400">#{order._id?.slice(-8)}</span>
                            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${config.color} border`}>
                              {config.label}
                            </span>
                            <PaymentStatusBadge status={order.paymentStatus} />
                          </div>
                          <p className="text-sm font-semibold text-surface-800 mt-1">
                            {order.customer || order.customerId?.name || 'Customer'}
                          </p>
                          <div className="flex items-center gap-4 mt-1 text-xs text-surface-400">
                            <span>{formatDate(order.date || order.createdAt)}</span>
                            {order.items && <span>{order.items.length} item{order.items.length > 1 ? 's' : ''}</span>}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          <p className="text-lg font-bold text-surface-800">{formatCurrency(order.total || 0)}</p>
                          <p className="text-xs text-surface-400">{getPaymentLabel(order.paymentMethod)}</p>
                        </div>

                        <Link
                          to={`${prefix}/orders/history/${order._id}`}
                          state={{
                            backTo: `${prefix}/orders/history`,
                            backLabel: isAdminRoute ? 'Back to Orders' : 'Back to My Orders',
                          }}
                          className="px-3 py-2 rounded-xl bg-primary-50 text-primary-700 hover:bg-primary-100 text-xs font-semibold transition-colors border border-primary-200"
                        >
                          {isAdminRoute ? 'View Details' : 'Track Order'}
                        </Link>

                        {canReorder && (
                          <button
                            onClick={() => handleReorder(order)}
                            className="px-3 py-2 rounded-xl bg-emerald-50 text-emerald-700 hover:bg-emerald-100 text-xs font-semibold transition-colors border border-emerald-200"
                          >
                            Reorder
                          </button>
                        )}

                        {isAdmin && nextStatuses.length > 0 && (
                          <button
                            onClick={() => setActionOrderId(isExpanded ? null : order._id)}
                            className="px-3 py-2 rounded-xl bg-primary-50 text-primary-600 hover:bg-primary-100 text-xs font-semibold transition-colors border border-primary-200"
                          >
                            {isExpanded ? 'Close' : 'Update Status'}
                          </button>
                        )}

                        {currentRole === 'owner' && (
                          <button
                            onClick={() => setDeleteId(order._id)}
                            className="px-3 py-2 rounded-xl bg-red-50 text-red-600 hover:bg-red-100 text-xs font-semibold transition-colors border border-red-200"
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </div>

                    {delivery && (
                      <div className="mt-3 pt-3 border-t border-surface-100">
                        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                          <div className="flex items-start gap-3 min-w-0">
                            <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium ${deliveryConfig.color} border shrink-0`}>
                              <span>{deliveryConfig.icon}</span>
                              {deliveryConfig.label}
                            </span>
                            <div className="min-w-0">
                              <p className={`text-xs font-semibold ${riderName ? 'text-surface-700' : 'text-amber-600'}`}>
                                Rider: {riderName || 'Not assigned'}
                              </p>
                              <p className="text-xs text-surface-400 truncate">
                                {delivery.riderPhone ? `Phone: ${delivery.riderPhone}` : 'Phone: Not set'}
                                {delivery.vehicleNumber ? ` | Vehicle: ${delivery.vehicleNumber}` : ''}
                              </p>
                            </div>
                          </div>
                          <div className="flex flex-wrap gap-2 text-xs">
                            {delivery.estimatedDelivery && (
                              <span className="px-2.5 py-1 rounded-lg bg-surface-50 border border-surface-100 text-surface-500">
                                ETA: {formatDate(delivery.estimatedDelivery)}
                              </span>
                            )}
                            {(delivery.deliveredAt || delivery.deliveryDate) && (
                              <span className="px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-100 text-emerald-600">
                                Delivered: {formatDateTime(delivery.deliveredAt || delivery.deliveryDate)}
                              </span>
                            )}
                            {delivery.failedReason && (
                              <span className="px-2.5 py-1 rounded-lg bg-orange-50 border border-orange-100 text-orange-600">
                                {delivery.failedReason}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    )}

                    {order.items && order.items.length > 0 && (
                      <div className="mt-3 pt-3 border-t border-surface-100">
                        <div className="flex flex-wrap gap-2">
                          {order.items.map((item, idx) => (
                            <span key={idx} className="inline-flex items-center gap-1 px-2.5 py-1 bg-surface-50 rounded-lg text-xs text-surface-600">
                              {getLocalizedOrderItemName(item, document.documentElement.lang)} x {item.qty || item.quantity}
                              {isCustomerView && order.status === 'delivered' && getProductIdFromOrderItem(item) && (
                                <Link
                                  to={`${prefix}/orders/reviews?product=${getProductIdFromOrderItem(item)}&order=${order._id}&new=1`}
                                  className="ml-1 font-semibold text-primary-700 hover:text-primary-800"
                                >
                                  Review
                                </Link>
                              )}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  <AnimatePresence>
                    {isAdmin && isExpanded && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="border-t border-surface-100 bg-surface-50 overflow-hidden"
                      >
                        <div className="p-4">
                          <p className="text-xs font-semibold text-surface-600 mb-3">Update order status:</p>
                          <div className="flex flex-wrap gap-2">
                            {nextStatuses.map((status) => {
                              const sc = statusConfig[status] || statusConfig.pending;
                              const isCancelled = status === 'cancelled';
                              return (
                                <button
                                  key={status}
                                  disabled={updating === order._id}
                                  onClick={() => handleUpdateStatus(order._id, status)}
                                  className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold transition-all border shadow-sm hover:shadow-md disabled:opacity-50 ${
                                    isCancelled
                                      ? 'bg-red-50 text-red-600 border-red-200 hover:bg-red-100'
                                      : `${sc.color} hover:opacity-90`
                                  }`}
                                >
                                  {updating === order._id ? (
                                    <div className="w-3 h-3 border-2 border-current border-t-transparent rounded-full animate-spin" />
                                  ) : (
                                    <span>{sc.icon}</span>
                                  )}
                                  Mark as {sc.label}
                                </button>
                              );
                            })}
                          </div>
                          <div className="mt-4">
                            <div className="flex items-center gap-1">
                              {statusFlow.map((s, idx) => {
                                const currentIdx = statusFlow.indexOf(order.status);
                                const isCompleted = idx <= currentIdx;
                                const isCurrent = idx === currentIdx;
                                return (
                                  <div key={s} className="flex items-center flex-1">
                                    <div className={`flex-1 h-1.5 rounded-full transition-colors ${isCompleted ? 'bg-primary-500' : 'bg-surface-200'}`} />
                                    {idx < statusFlow.length - 1 && (
                                      <div className={`w-2 h-2 rounded-full mx-0.5 shrink-0 ${isCompleted && !isCurrent ? 'bg-primary-500' : isCurrent ? 'bg-primary-500 ring-2 ring-primary-200' : 'bg-surface-200'}`} />
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                            <div className="flex justify-between mt-1">
                              {statusFlow.map((s) => (
                                <span key={s} className="text-[10px] text-surface-400 capitalize">{s}</span>
                              ))}
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              );
            })}
          </AnimatePresence>
        )}
      </div>
      <ConfirmDialog
        isOpen={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={handleDelete}
        title="Delete Order?"
        message="This action cannot be undone. The order will be permanently removed."
      />
    </div>
  );
};

export default OrderHistory;

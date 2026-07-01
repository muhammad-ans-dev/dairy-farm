/**
 * DeliveryList - Professional delivery management with rider tracking
 */
import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { toast } from 'react-toastify';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import deliveryService from '../../services/deliveryService';
import { formatDate, formatDateTime } from '../../utils/helpers';
import { useRoutePrefix } from '../../hooks/useRoutePrefix';
import { useAuth } from '../../hooks/useAuth';

const deliveryFlow = ['pending', 'assigned', 'picked_up', 'in_transit', 'delivered'];
const activeStatuses = ['assigned', 'picked_up', 'dispatched', 'in_transit'];
const issueStatuses = ['failed', 'canceled'];

const statusConfig = {
  pending: { color: 'bg-amber-100 text-amber-700 border-amber-200', icon: '⏳', label: 'Pending' },
  assigned: { color: 'bg-sky-100 text-sky-700 border-sky-200', icon: '👤', label: 'Rider Assigned' },
  picked_up: { color: 'bg-indigo-100 text-indigo-700 border-indigo-200', icon: '📦', label: 'Picked Up' },
  dispatched: { color: 'bg-indigo-100 text-indigo-700 border-indigo-200', icon: '📦', label: 'Dispatched' },
  in_transit: { color: 'bg-blue-100 text-blue-700 border-blue-200', icon: '🚚', label: 'In Transit' },
  delivered: { color: 'bg-emerald-100 text-emerald-700 border-emerald-200', icon: '✅', label: 'Delivered' },
  failed: { color: 'bg-orange-100 text-orange-700 border-orange-200', icon: '⚠️', label: 'Failed Attempt' },
  canceled: { color: 'bg-red-100 text-red-700 border-red-200', icon: '❌', label: 'Canceled' },
  confirmed: { color: 'bg-blue-100 text-blue-700 border-blue-200', icon: '✅', label: 'Confirmed' },
  processing: { color: 'bg-purple-100 text-purple-700 border-purple-200', icon: '🔄', label: 'Processing' },
  shipped: { color: 'bg-indigo-100 text-indigo-700 border-indigo-200', icon: '🚚', label: 'Shipped' },
  cancelled: { color: 'bg-red-100 text-red-700 border-red-200', icon: '❌', label: 'Cancelled' },
};

const filterOptions = [
  { value: 'all', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'active', label: 'Active' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'issues', label: 'Issues' },
];

const getProgressIndex = (status) => {
  if (status === 'dispatched') return deliveryFlow.indexOf('picked_up');
  return deliveryFlow.indexOf(status);
};

const getNextAction = (delivery) => {
  const riderName = delivery.riderName || delivery.deliveredBy;

  if (delivery.status === 'pending') {
    return riderName
      ? { label: 'Mark Assigned', status: 'assigned', color: 'bg-sky-50 text-sky-600 hover:bg-sky-100 border-sky-200' }
      : { label: 'Assign Rider', editOnly: true, color: 'bg-primary-50 text-primary-600 hover:bg-primary-100 border-primary-200' };
  }
  if (delivery.status === 'assigned') {
    return { label: 'Picked Up', status: 'picked_up', color: 'bg-indigo-50 text-indigo-600 hover:bg-indigo-100 border-indigo-200' };
  }
  if (delivery.status === 'picked_up' || delivery.status === 'dispatched') {
    return { label: 'In Transit', status: 'in_transit', color: 'bg-blue-50 text-blue-600 hover:bg-blue-100 border-blue-200' };
  }
  if (delivery.status === 'in_transit') {
    return { label: 'Delivered', status: 'delivered', color: 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100 border-emerald-200' };
  }
  return null;
};

const DeliveryTimeline = ({ status }) => {
  const progressIndex = getProgressIndex(status);
  const isIssue = issueStatuses.includes(status);

  return (
    <div className="mt-4 pt-3 border-t border-surface-100">
      <div className="grid grid-cols-5 gap-2">
        {deliveryFlow.map((step, index) => {
          const config = statusConfig[step];
          const isDone = !isIssue && progressIndex >= index;
          const isCurrent = !isIssue && progressIndex === index;

          return (
            <div key={step} className="min-w-0">
              <div className={`h-1.5 rounded-full transition-colors ${isDone ? 'bg-primary-500' : 'bg-surface-200'}`} />
              <div className="flex items-center gap-1 mt-1.5">
                <span className={`w-2 h-2 rounded-full shrink-0 ${isCurrent ? 'bg-primary-600 ring-2 ring-primary-200' : isDone ? 'bg-primary-500' : 'bg-surface-300'}`} />
                <span className={`text-[10px] leading-tight truncate ${isCurrent ? 'text-primary-700 font-semibold' : 'text-surface-400'}`}>
                  {config.label}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

const DeliveryList = () => {
  const [deliveries, setDeliveries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [updating, setUpdating] = useState(null);
  const [deleteId, setDeleteId] = useState(null);
  const navigate = useNavigate();
  const prefix = useRoutePrefix();
  const { adminUser } = useAuth();
  const isOwner = adminUser?.role === 'owner';

  useEffect(() => {
    const fetchDeliveries = async () => {
      try {
        setDeliveries(await deliveryService.getAll());
      } catch (e) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    };
    fetchDeliveries();
  }, []);

  const handleStatusUpdate = async (id, newStatus) => {
    setUpdating(id);
    try {
      const updatedDelivery = await deliveryService.update(id, { status: newStatus });
      setDeliveries(prev =>
        prev.map(d => d._id === id ? updatedDelivery : d)
      );
      toast.success('Delivery status updated');
    } catch (e) {
      toast.error(e.response?.data?.message || 'Failed to update delivery');
    } finally {
      setUpdating(null);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await deliveryService.delete(deleteId);
      setDeliveries(prev => prev.filter(d => d._id !== deleteId));
    } catch (e) {
      toast.error(e.response?.data?.message || 'Failed to delete delivery');
    } finally {
      setDeleteId(null);
    }
  };

  const matchesFilter = (delivery) => {
    if (filter === 'all') return true;
    if (filter === 'active') return activeStatuses.includes(delivery.status);
    if (filter === 'issues') return issueStatuses.includes(delivery.status);
    return delivery.status === filter;
  };

  const filtered = deliveries.filter(d => {
    const riderName = d.riderName || d.deliveredBy || '';
    const orderId = d.order?._id || d.order || '';
    const matchesSearch = !search ||
      orderId.toString().toLowerCase().includes(search.toLowerCase()) ||
      (d.order?.customer || '').toLowerCase().includes(search.toLowerCase()) ||
      riderName.toLowerCase().includes(search.toLowerCase()) ||
      (d.riderPhone || '').toLowerCase().includes(search.toLowerCase()) ||
      (d.vehicleNumber || '').toLowerCase().includes(search.toLowerCase()) ||
      (d.address || '').toLowerCase().includes(search.toLowerCase()) ||
      (d.branch?.name || '').toLowerCase().includes(search.toLowerCase());
    return matchesFilter(d) && matchesSearch;
  });

  const stats = {
    total: deliveries.length,
    pending: deliveries.filter(d => d.status === 'pending').length,
    active: deliveries.filter(d => activeStatuses.includes(d.status)).length,
    delivered: deliveries.filter(d => d.status === 'delivered').length,
    issues: deliveries.filter(d => issueStatuses.includes(d.status)).length,
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="w-10 h-10 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <>
      <div className="space-y-6 animate-fade-in-up">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-surface-800 flex items-center gap-2">🚚 Delivery Management</h1>
            <p className="text-surface-500 text-sm mt-1">Track rider assignments, delivery progress, and linked order status</p>
          </div>
          <Link to={`${prefix}/deliveries/add`} className="inline-flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-primary-600 to-primary-700 text-white rounded-xl text-sm font-semibold hover:from-primary-700 hover:to-primary-800 transition-all shadow-lg shadow-primary-600/25">
            + Add Delivery
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {[
            { label: 'Total', value: stats.total, icon: '📊', color: 'from-surface-500 to-surface-600' },
            { label: 'Pending', value: stats.pending, icon: '⏳', color: 'from-amber-500 to-amber-600' },
            { label: 'Active', value: stats.active, icon: '🚚', color: 'from-blue-500 to-blue-600' },
            { label: 'Delivered', value: stats.delivered, icon: '✅', color: 'from-emerald-500 to-emerald-600' },
            { label: 'Issues', value: stats.issues, icon: '⚠️', color: 'from-orange-500 to-red-500' },
          ].map(s => (
            <div key={s.label} className="bg-white rounded-xl border border-surface-200 p-4 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-surface-500 font-medium">{s.label}</p>
                  <p className="text-2xl font-bold text-surface-800 mt-1">{s.value}</p>
                </div>
                <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${s.color} flex items-center justify-center text-white text-lg shadow-sm`}>
                  {s.icon}
                </div>
              </div>
            </div>
          ))}
        </div>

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
                placeholder="Search by order, customer, rider, vehicle, address..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-surface-200 bg-surface-50 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
              />
            </div>
            <div className="flex gap-2 flex-wrap">
              {filterOptions.map(option => (
                <button
                  key={option.value}
                  onClick={() => setFilter(option.value)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                    filter === option.value ? 'bg-primary-600 text-white shadow-sm' : 'bg-surface-100 text-surface-600 hover:bg-surface-200'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {error ? (
          <div className="bg-white rounded-xl border border-red-200 p-8 text-center">
            <span className="text-4xl block mb-2">⚠️</span>
            <p className="text-red-500 font-medium">{error}</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white rounded-xl border border-surface-200 p-12 text-center">
            <span className="text-5xl block mb-4">🚚</span>
            <h3 className="text-lg font-semibold text-surface-700 mb-1">No deliveries found</h3>
            <p className="text-surface-500 text-sm">{filter !== 'all' ? 'Try changing the filter' : 'Deliveries will appear when orders are placed.'}</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((delivery, i) => {
              const config = statusConfig[delivery.status] || statusConfig.pending;
              const nextAction = getNextAction(delivery);
              const riderName = delivery.riderName || delivery.deliveredBy;
              const orderNumber = delivery.order?._id || delivery.order;
              const orderConfig = statusConfig[delivery.order?.status] || null;

              return (
                <motion.div
                  key={delivery._id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.03 }}
                  className="bg-white rounded-xl border border-surface-200 p-4 shadow-sm hover:shadow-md transition-shadow"
                >
                  <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                    <div className="flex items-start gap-3 flex-1 min-w-0">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg ${config.color} border shrink-0`}>
                        {config.icon}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono text-xs text-surface-400">#{orderNumber?.toString().slice(-8) || delivery._id?.slice(-8)}</span>
                          <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${config.color} border`}>
                            {config.label}
                          </span>
                          {delivery.order?.status && (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-surface-100 text-surface-600 border border-surface-200">
                              Order: {orderConfig?.label || delivery.order.status}
                            </span>
                          )}
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-3">
                          <div className="space-y-1">
                            <p className="text-sm font-semibold text-surface-800">{delivery.order?.customer || 'Customer'}</p>
                            {delivery.branch?.name && (
                              <p className="text-xs text-surface-500">🏢 {delivery.branch.name}</p>
                            )}
                            {delivery.address && (
                              <p className="text-xs text-surface-400">📍 {delivery.address}</p>
                            )}
                            {delivery.phone && (
                              <p className="text-xs text-surface-400">☎ {delivery.phone}</p>
                            )}
                          </div>

                          <div className="space-y-1">
                            <p className={`text-sm font-semibold ${riderName ? 'text-surface-800' : 'text-amber-600'}`}>
                              👤 {riderName || 'Rider not assigned'}
                            </p>
                            {delivery.riderPhone && (
                              <p className="text-xs text-surface-400">☎ {delivery.riderPhone}</p>
                            )}
                            {delivery.vehicleNumber && (
                              <p className="text-xs text-surface-400">Vehicle: {delivery.vehicleNumber}</p>
                            )}
                            {delivery.trackingNotes && (
                              <p className="text-xs text-surface-500 line-clamp-2">{delivery.trackingNotes}</p>
                            )}
                          </div>
                        </div>

                        {issueStatuses.includes(delivery.status) && delivery.failedReason && (
                          <div className="mt-3 px-3 py-2 rounded-lg bg-orange-50 border border-orange-200 text-xs text-orange-700">
                            {delivery.failedReason}
                          </div>
                        )}

                        <DeliveryTimeline status={delivery.status} />
                      </div>
                    </div>

                    <div className="lg:w-64 space-y-3">
                      <div className="grid grid-cols-2 lg:grid-cols-1 gap-2 text-xs">
                        <div className="rounded-lg bg-surface-50 border border-surface-100 px-3 py-2">
                          <p className="text-surface-400">ETA</p>
                          <p className="font-semibold text-surface-700">{delivery.estimatedDelivery ? formatDate(delivery.estimatedDelivery) : 'Not set'}</p>
                        </div>
                        <div className="rounded-lg bg-surface-50 border border-surface-100 px-3 py-2">
                          <p className="text-surface-400">Last Update</p>
                          <p className="font-semibold text-surface-700">{formatDateTime(delivery.updatedAt || delivery.createdAt)}</p>
                        </div>
                        {(delivery.deliveredAt || delivery.deliveryDate) && (
                          <div className="rounded-lg bg-emerald-50 border border-emerald-100 px-3 py-2 lg:col-span-1 col-span-2">
                            <p className="text-emerald-500">Delivered</p>
                            <p className="font-semibold text-emerald-700">{formatDateTime(delivery.deliveredAt || delivery.deliveryDate)}</p>
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 flex-wrap lg:justify-end">
                        {nextAction && (
                          <button
                            disabled={updating === delivery._id}
                            onClick={() => nextAction.editOnly ? navigate(`${prefix}/deliveries/edit/${delivery._id}`) : handleStatusUpdate(delivery._id, nextAction.status)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors border disabled:opacity-50 ${nextAction.color}`}
                          >
                            {updating === delivery._id ? 'Updating...' : nextAction.label}
                          </button>
                        )}
                        <button
                          onClick={() => navigate(`${prefix}/deliveries/edit/${delivery._id}`)}
                          className="px-3 py-1.5 rounded-lg bg-surface-50 text-surface-600 hover:bg-surface-100 text-xs font-medium transition-colors border border-surface-200"
                        >
                          Edit
                        </button>
                        {isOwner && (
                          <button
                            onClick={() => setDeleteId(delivery._id)}
                            className="px-3 py-1.5 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 text-xs font-medium transition-colors border border-red-200"
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
      <ConfirmDialog isOpen={!!deleteId} onClose={() => setDeleteId(null)} onConfirm={handleDelete} title="Delete Delivery?" message="This delivery record will be permanently removed." />
    </>
  );
};

export default DeliveryList;

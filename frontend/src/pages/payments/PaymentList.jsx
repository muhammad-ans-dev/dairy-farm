/**
 * PaymentList - Admin order payment verification.
 * COD and manual bank transfer records are created from orders.
 */
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import DataTable from '../../components/ui/DataTable';
import paymentService from '../../services/paymentService';
import { useAuth } from '../../hooks/useAuth';
import { formatCurrency, formatDateTime } from '../../utils/helpers';
import { exportRowsToCSV, printReport } from '../../utils/reportExports';

const statusStyles = {
  pending: 'bg-amber-50 text-amber-700 border-amber-200',
  completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  failed: 'bg-red-50 text-red-700 border-red-200',
  refunded: 'bg-sky-50 text-sky-700 border-sky-200',
};

const statusLabels = {
  pending: 'Pending',
  completed: 'Paid',
  failed: 'Failed',
  refunded: 'Refunded',
};

const methodLabels = {
  cod: 'Cash on Delivery',
  bank_transfer: 'Bank Transfer',
  online: 'Online Payment',
  cash: 'Cash',
  card: 'Card',
};

const getReceiptUrl = (receipt) => receipt?.secureUrl || receipt?.url || receipt?.dataUrl || '';

const MetricCard = ({ label, value, tone = 'surface', helper }) => {
  const tones = {
    surface: 'border-surface-200 bg-white text-surface-800',
    emerald: 'border-emerald-100 bg-emerald-50 text-emerald-700',
    amber: 'border-amber-100 bg-amber-50 text-amber-700',
    red: 'border-red-100 bg-red-50 text-red-700',
  };

  return (
    <div className={`rounded-xl border p-4 shadow-sm ${tones[tone] || tones.surface}`}>
      <p className="text-xs font-semibold opacity-75">{label}</p>
      <p className="text-xl font-bold mt-1">{value}</p>
      {helper && <p className="text-[11px] opacity-70 mt-1">{helper}</p>}
    </div>
  );
};

const PaymentList = () => {
  const { adminUser } = useAuth();
  const isOwner = adminUser?.role === 'owner';
  const [payments, setPayments] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [methodFilter, setMethodFilter] = useState('all');
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ status: 'pending', transactionRef: '', verificationNote: '' });
  const [saving, setSaving] = useState(false);

  const loadPayments = async () => {
    setLoading(true);
    try {
      const [paymentRows, paymentSummary] = await Promise.all([
        paymentService.getAll(),
        paymentService.getSummary(),
      ]);
      setPayments(paymentRows);
      setSummary(paymentSummary);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load payments');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPayments();
  }, []);

  const filteredPayments = useMemo(() => payments
    .map((payment) => ({
      ...payment,
      orderNo: payment.order?._id?.slice(-8) || '-',
      customerName: payment.order?.customer || 'Customer',
      methodLabel: methodLabels[payment.method] || payment.method || '-',
      statusLabel: statusLabels[payment.status] || payment.status || '-',
      receiptUrl: getReceiptUrl(payment.receipt),
      receiptStatus: getReceiptUrl(payment.receipt) ? 'Receipt uploaded' : 'No receipt',
    }))
    .filter((payment) => statusFilter === 'all' || payment.status === statusFilter)
    .filter((payment) => methodFilter === 'all' || payment.method === methodFilter),
  [methodFilter, payments, statusFilter]);

  const stats = useMemo(() => payments.reduce((summary, payment) => {
    const amount = payment.amount || 0;
    summary.total += amount;
    if (payment.status === 'completed') summary.completed += amount;
    if (payment.status === 'pending') {
      summary.pending += amount;
      summary.pendingCount += 1;
    }
    if (payment.method === 'bank_transfer' && payment.status === 'pending') summary.bankPending += 1;
    if (payment.method === 'cod' && payment.status === 'pending') summary.codPending += 1;
    if (['failed', 'refunded'].includes(payment.status)) summary.failedOrRefunded += 1;
    return summary;
  }, { total: 0, completed: 0, pending: 0, pendingCount: 0, bankPending: 0, codPending: 0, failedOrRefunded: 0 }), [payments]);

  const hasActiveFilters = statusFilter !== 'all' || methodFilter !== 'all';

  const openReview = (payment) => {
    setEditing(payment);
    setForm({
      status: payment.status || 'pending',
      transactionRef: payment.transactionRef || '',
      verificationNote: payment.verificationNote || '',
    });
  };

  const reportColumns = [
    { header: 'Customer', key: 'customerName' },
    { header: 'Order', key: 'orderNo', value: (row) => row.orderNo },
    { header: 'Amount', key: 'amount', value: (row) => row.amount || 0 },
    { header: 'Method', key: 'methodLabel' },
    { header: 'Status', key: 'statusLabel' },
    { header: 'Receipt', key: 'receiptStatus' },
    { header: 'Reference', key: 'transactionRef', value: (row) => row.transactionRef || '' },
    { header: 'Date', key: 'paymentDate', value: (row) => formatDateTime(row.paymentDate || row.createdAt) },
  ];

  const exportReport = () => {
    exportRowsToCSV({
      filename: 'payment-report',
      columns: reportColumns,
      rows: filteredPayments,
    });
  };

  const printPaymentReport = () => {
    printReport({
      title: 'Payment Report',
      subtitle: 'COD and manual bank transfer payment records',
      summary: [
        { label: 'Pending COD', value: stats.codPending },
        { label: 'Pending Bank Transfers', value: stats.bankPending },
        { label: 'Verified Paid', value: formatCurrency(stats.completed) },
        { label: 'Failed / Refunded', value: stats.failedOrRefunded },
      ],
      sections: [{ title: 'Payments', columns: reportColumns, rows: filteredPayments }],
    });
  };

  const handleSave = async (event) => {
    event.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      const updated = await paymentService.update(editing._id, form);
      setPayments((prev) => prev.map((payment) => (payment._id === updated._id ? updated : payment)));
      setSummary(await paymentService.getSummary());
      setEditing(null);
      toast.success('Payment updated and order synced');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update payment');
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    {
      header: 'Payment',
      accessor: 'customerName',
      render: (row) => (
        <div>
          <p className="font-semibold text-surface-800">{row.customerName}</p>
          {row.order?._id ? (
            <p className="text-xs text-surface-400">
              Order #{row.orderNo}
            </p>
          ) : (
            <p className="text-xs text-surface-400">No linked order</p>
          )}
        </div>
      ),
    },
    {
      header: 'Amount',
      accessor: 'amount',
      render: (row) => <span className="font-bold text-surface-800">{formatCurrency(row.amount || 0)}</span>,
    },
    {
      header: 'Method',
      accessor: 'methodLabel',
      render: (row) => (
        <div>
          <p className="font-medium text-surface-700">{row.methodLabel}</p>
          {row.transactionRef && <p className="text-xs text-surface-400">Ref: {row.transactionRef}</p>}
        </div>
      ),
    },
    {
      header: 'Status',
      accessor: 'statusLabel',
      render: (row) => (
        <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium border ${statusStyles[row.status] || statusStyles.pending}`}>
          {row.statusLabel}
        </span>
      ),
    },
    {
      header: 'Receipt',
      accessor: 'receiptStatus',
      render: (row) => row.receiptUrl ? (
        <a href={row.receiptUrl} target="_blank" rel="noopener noreferrer" className="text-xs font-semibold text-primary-700 hover:text-primary-800">
          View receipt
        </a>
      ) : (
        <span className="text-xs text-surface-400">Not uploaded</span>
      ),
    },
    {
      header: 'Order Sync',
      accessor: 'orderPaymentStatus',
      render: (row) => (
        <div>
          <p className="capitalize text-surface-700">{row.order?.paymentStatus || '-'}</p>
          <p className="text-xs text-surface-400 capitalize">{row.order?.status || 'No order status'}</p>
        </div>
      ),
    },
    {
      header: 'Date',
      accessor: 'paymentDate',
      render: (row) => formatDateTime(row.paymentDate || row.createdAt),
    },
  ];

  return (
    <div className="space-y-4 animate-fade-in-up">
      <div className="rounded-2xl border border-surface-200 bg-white shadow-sm p-5">
        <div className="flex flex-col xl:flex-row xl:items-start justify-between gap-5">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold text-surface-800">Payments</h1>
              {stats.pendingCount > 0 && (
                <span className="px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-100 text-xs font-bold">
                  {stats.pendingCount} pending
                </span>
              )}
            </div>
            <p className="text-surface-500 text-sm mt-1">
              Verify COD and manual bank transfer records synced from customer orders.
            </p>
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
              <MetricCard label="Verified Paid" value={formatCurrency(stats.completed)} tone="emerald" helper="Confirmed payments" />
              <MetricCard label="Pending Amount" value={formatCurrency(stats.pending)} tone="amber" helper={`${stats.bankPending} bank, ${stats.codPending} COD`} />
              <MetricCard label="Failed / Refunded" value={stats.failedOrRefunded} tone="red" helper="Needs follow-up" />
            </div>
          </div>

          <div className="w-full xl:w-auto space-y-3">
            <div className="flex flex-wrap xl:justify-end gap-2">
              <button onClick={exportReport} className="px-3 py-2 rounded-xl border border-surface-300 bg-white text-sm font-semibold text-surface-600 hover:bg-surface-50">
                Export CSV
              </button>
              <button onClick={printPaymentReport} className="px-3 py-2 rounded-xl border border-surface-300 bg-white text-sm font-semibold text-surface-600 hover:bg-surface-50">
                Print PDF
              </button>
            </div>
            <div className="rounded-xl border border-surface-200 bg-surface-50 p-3">
              <p className="text-xs font-bold text-surface-500 uppercase tracking-wider mb-2">Filters</p>
              <div className="flex flex-wrap gap-2">
                <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="px-3 py-2 rounded-xl border border-surface-300 bg-white text-sm">
                  <option value="all">All statuses</option>
                  <option value="pending">Pending</option>
                  <option value="completed">Paid</option>
                  <option value="failed">Failed</option>
                  <option value="refunded">Refunded</option>
                </select>
                <select value={methodFilter} onChange={(event) => setMethodFilter(event.target.value)} className="px-3 py-2 rounded-xl border border-surface-300 bg-white text-sm">
                  <option value="all">All methods</option>
                  <option value="cod">COD</option>
                  <option value="bank_transfer">Bank Transfer</option>
                </select>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={() => {
                      setStatusFilter('all');
                      setMethodFilter('all');
                    }}
                    className="px-3 py-2 rounded-xl border border-surface-300 bg-white text-sm font-semibold text-surface-600 hover:bg-surface-100"
                  >
                    Clear
                  </button>
                )}
              </div>
              <p className="text-[11px] text-surface-400 mt-2">
                Showing {filteredPayments.length} of {payments.length} payment records.
              </p>
            </div>
          </div>
        </div>
      </div>

      {summary?.pendingBankTransfers?.length > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-sm font-bold text-amber-800">Bank transfers need review</p>
            <p className="text-xs text-amber-700 mt-1">
              {summary.pendingBankTransfers.length} recent pending bank transfer{summary.pendingBankTransfers.length === 1 ? '' : 's'} are waiting for owner verification.
            </p>
          </div>
          <button
            onClick={() => {
              setMethodFilter('bank_transfer');
              setStatusFilter('pending');
            }}
            className="px-4 py-2 rounded-xl bg-white text-amber-700 text-sm font-semibold border border-amber-200 hover:bg-amber-100"
          >
            Review pending
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <MetricCard label="Total Recorded" value={formatCurrency(stats.total)} helper={`${payments.length} payment records`} />
        <MetricCard label="Bank Transfers Pending" value={stats.bankPending} helper="Receipt review queue" />
        <MetricCard label="COD Pending" value={stats.codPending} helper="Collect at delivery" />
      </div>

      <DataTable
        columns={columns}
        data={filteredPayments}
        loading={loading}
        searchPlaceholder="Search by customer, order, method..."
        emptyIcon="-"
        emptyTitle="No payment records"
        emptyMessage="Order payment records will appear here."
        actions={(row) => (
          <div className="flex items-center gap-2 justify-end">
            {isOwner && (
              <button onClick={() => openReview(row)} className="px-2.5 py-1 text-xs rounded-lg bg-accent-50 text-accent-600 hover:bg-accent-100 font-medium">
                Review
              </button>
            )}
            {row.order?._id && (
              <Link
                to={`/admin/orders/history/${row.order._id}`}
                state={{ backTo: '/admin/payments', backLabel: 'Back to Payments' }}
                className="px-2.5 py-1 text-xs rounded-lg bg-primary-50 text-primary-700 hover:bg-primary-100 font-medium"
              >
                View Order
              </Link>
            )}
          </div>
        )}
      />

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-surface-900/40 px-4">
          <form onSubmit={handleSave} className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white rounded-2xl border border-surface-200 shadow-xl p-6 space-y-4">
            <div>
              <h2 className="text-lg font-bold text-surface-800">Review Payment</h2>
              <p className="text-xs text-surface-500 mt-1">Updating status will sync the linked order payment status.</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <div className="p-3 rounded-xl bg-surface-50 border border-surface-100">
                <p className="text-xs text-surface-400">Customer</p>
                <p className="font-semibold text-surface-800">{editing.customerName}</p>
              </div>
              <div className="p-3 rounded-xl bg-surface-50 border border-surface-100">
                <p className="text-xs text-surface-400">Amount</p>
                <p className="font-semibold text-surface-800">{formatCurrency(editing.amount || 0)}</p>
              </div>
            </div>
            {editing.receiptUrl && (
              <div className="rounded-xl border border-emerald-100 bg-emerald-50 p-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-emerald-700">Customer receipt uploaded</p>
                    <p className="text-xs text-surface-500 mt-1">
                      {editing.receipt.fileName} · {editing.receipt.size ? `${Math.round(editing.receipt.size / 1024)} KB` : 'Size not set'}
                    </p>
                  </div>
                  <a href={editing.receiptUrl} target="_blank" rel="noopener noreferrer" className="px-3 py-2 rounded-lg bg-white text-primary-700 text-xs font-bold border border-emerald-100 hover:bg-emerald-100">
                    View Receipt
                  </a>
                </div>
              </div>
            )}
            {editing.method === 'bank_transfer' && !editing.receiptUrl && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3">
                <p className="text-xs font-bold text-amber-800">Receipt required</p>
                <p className="text-xs text-amber-700 mt-1">
                  Ask the customer to upload a bank transfer receipt before marking this payment as paid.
                </p>
              </div>
            )}
            <div>
              <label className="block text-xs font-semibold text-surface-600 mb-1">Status</label>
              <select value={form.status} onChange={(event) => setForm((prev) => ({ ...prev, status: event.target.value }))} className="w-full px-4 py-2.5 rounded-xl border border-surface-300 bg-white text-sm">
                <option value="pending">Pending</option>
                <option value="completed" disabled={editing.method === 'bank_transfer' && !editing.receiptUrl}>Paid / Verified</option>
                <option value="failed">Failed</option>
                <option value="refunded">Refunded</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-surface-600 mb-1">Reference</label>
              <input value={form.transactionRef} onChange={(event) => setForm((prev) => ({ ...prev, transactionRef: event.target.value }))} maxLength={120} className="w-full px-4 py-2.5 rounded-xl border border-surface-300 bg-white text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-surface-600 mb-1">Verification Note</label>
              <textarea value={form.verificationNote} onChange={(event) => setForm((prev) => ({ ...prev, verificationNote: event.target.value }))} maxLength={300} rows={3} className="w-full px-4 py-2.5 rounded-xl border border-surface-300 bg-white text-sm resize-none" />
            </div>
            <div className="rounded-xl border border-surface-200 bg-surface-50 p-3">
              <p className="text-xs font-bold text-surface-600 uppercase tracking-wider">Audit History</p>
              <div className="mt-3 space-y-2 max-h-48 overflow-y-auto pr-1">
                {(editing.auditTrail || []).length ? [...editing.auditTrail].reverse().map((audit, index) => (
                  <div key={`${audit.changedAt}-${index}`} className="rounded-lg bg-white border border-surface-100 p-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                      <p className="text-xs font-bold text-surface-800 capitalize">{String(audit.action || '').replace(/_/g, ' ')}</p>
                      <span className="text-[11px] text-surface-400">{audit.changedAt ? formatDateTime(audit.changedAt) : ''}</span>
                    </div>
                    <p className="text-xs text-surface-500 mt-1">
                      {(audit.previousStatus || '-') !== (audit.newStatus || '-')
                        ? `${statusLabels[audit.previousStatus] || audit.previousStatus || '-'} to ${statusLabels[audit.newStatus] || audit.newStatus || '-'}`
                        : statusLabels[audit.newStatus] || audit.newStatus || '-'}
                    </p>
                    {audit.note && <p className="text-xs text-surface-600 mt-1">{audit.note}</p>}
                    <p className="text-[11px] text-surface-400 mt-1">
                      By {audit.changedBy?.name || audit.role || 'System'}{audit.reference ? ` · Ref: ${audit.reference}` : ''}
                    </p>
                  </div>
                )) : (
                  <p className="text-xs text-surface-400">No audit entries yet.</p>
                )}
              </div>
            </div>
            <div className="flex gap-3 pt-2">
              <button type="button" onClick={() => setEditing(null)} className="flex-1 py-2.5 rounded-xl border border-surface-300 text-surface-600 font-semibold hover:bg-surface-50">
                Cancel
              </button>
              <button type="submit" disabled={saving} className="flex-1 py-2.5 rounded-xl bg-primary-600 text-white font-semibold hover:bg-primary-700 disabled:opacity-60">
                {saving ? 'Saving...' : 'Save Verification'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default PaymentList;

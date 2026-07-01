/**
 * TransactionHistory - Animal purchase/sale transactions with payment tracking
 */
import { useMemo, useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import DataTable from '../../components/ui/DataTable';
import salesService from '../../services/salesService';
import { formatCurrency, formatDate } from '../../utils/helpers';
import { useRoutePrefix } from '../../hooks/useRoutePrefix';

const paymentOptions = [
    { value: 'paid', label: 'Paid' },
    { value: 'partial', label: 'Partial' },
    { value: 'unpaid', label: 'Unpaid' },
];

const paymentMethodOptions = [
    { value: 'cash', label: 'Cash' },
    { value: 'bank_transfer', label: 'Bank Transfer' },
    { value: 'card', label: 'Card' },
    { value: 'cheque', label: 'Cheque' },
    { value: 'other', label: 'Other' },
];

const paymentColor = (status) => {
    if (status === 'paid') return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    if (status === 'partial') return 'bg-amber-50 text-amber-700 border-amber-200';
    return 'bg-red-50 text-red-700 border-red-200';
};

const toAmount = (value) => {
    const numberValue = Number(value);
    return Number.isFinite(numberValue) ? numberValue : 0;
};

const toDateInput = (date) => (date ? new Date(date).toISOString().slice(0, 10) : '');

const getPaidAmount = (transaction) => {
    if (transaction.amountPaid !== undefined && transaction.amountPaid !== null) return transaction.amountPaid;
    return transaction.paymentStatus ? 0 : transaction.price || 0;
};

const getBalanceDue = (transaction) => {
    if (transaction.balanceDue !== undefined && transaction.balanceDue !== null) return transaction.balanceDue;
    return Math.max((transaction.price || 0) - getPaidAmount(transaction), 0);
};

const TransactionHistory = () => {
    const prefix = useRoutePrefix();
    const [transactions, setTransactions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [editingPayment, setEditingPayment] = useState(null);
    const [paymentForm, setPaymentForm] = useState({});
    const [savingPayment, setSavingPayment] = useState(false);

    useEffect(() => {
        const fetch = async () => {
            try {
                setTransactions(await salesService.getTransactions());
            } catch (e) {
                console.error(e);
            } finally {
                setLoading(false);
            }
        };
        fetch();
    }, []);

    const stats = useMemo(() => transactions.reduce(
        (summary, transaction) => {
            const price = transaction.price || 0;
            const paid = getPaidAmount(transaction);
            const due = getBalanceDue(transaction);

            if (transaction.type === 'sale') {
                summary.salesValue += price;
                summary.salesReceived += paid;
                summary.salesDue += due;
            } else {
                summary.purchaseCost += price;
                summary.purchasePaid += paid;
                summary.purchaseDue += due;
            }

            return summary;
        },
        { salesValue: 0, salesReceived: 0, salesDue: 0, purchaseCost: 0, purchasePaid: 0, purchaseDue: 0 }
    ), [transactions]);

    const openPaymentModal = (transaction) => {
        setEditingPayment(transaction);
        setPaymentForm({
            paymentStatus: transaction.paymentStatus || (getBalanceDue(transaction) > 0 ? 'partial' : 'paid'),
            amountPaid: getPaidAmount(transaction),
            paymentMethod: transaction.paymentMethod || 'cash',
            paymentDueDate: toDateInput(transaction.paymentDueDate),
            invoiceNumber: transaction.invoiceNumber || '',
            receiptNumber: transaction.receiptNumber || '',
            notes: transaction.notes || '',
        });
    };

    const closePaymentModal = () => {
        setEditingPayment(null);
        setPaymentForm({});
    };

    const handlePaymentField = (field, value) => {
        setPaymentForm((prev) => ({ ...prev, [field]: value }));
    };

    const handlePaymentSave = async (event) => {
        event.preventDefault();
        if (!editingPayment) return;

        const price = editingPayment.price || 0;
        const amountPaid = toAmount(paymentForm.amountPaid);
        if (paymentForm.paymentStatus === 'partial' && amountPaid <= 0) {
            toast.error('Please enter the paid or received amount');
            return;
        }

        const payload = {
            ...paymentForm,
            amountPaid: paymentForm.paymentStatus === 'paid' ? price : paymentForm.paymentStatus === 'unpaid' ? 0 : amountPaid,
        };

        setSavingPayment(true);
        try {
            const updated = await salesService.updatePayment(editingPayment._id, payload);
            setTransactions((prev) => prev.map((transaction) => (transaction._id === updated._id ? updated : transaction)));
            toast.success('Payment updated');
            closePaymentModal();
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed to update payment');
        } finally {
            setSavingPayment(false);
        }
    };

    const columns = [
        {
            header: 'Type',
            accessor: 'type',
            render: (row) => (
                <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${row.type === 'purchase' ? 'bg-blue-100 text-blue-700' : 'bg-green-100 text-green-700'}`}>
                    {row.type === 'purchase' ? 'Purchase' : 'Sale'}
                </span>
            ),
        },
        { header: 'Animal', accessor: 'animalTag', render: (row) => <span className="font-mono text-xs font-semibold">{row.animalTag}</span> },
        { header: 'Breed', accessor: 'breed' },
        {
            header: 'Amount',
            accessor: 'price',
            render: (row) => (
                <div>
                    <p className="font-semibold">{formatCurrency(row.price || 0)}</p>
                    <p className="text-xs text-surface-400">{row.type === 'sale' ? 'Sale price' : 'Purchase cost'}</p>
                </div>
            ),
        },
        {
            header: 'Paid / Received',
            accessor: 'amountPaid',
            render: (row) => <span className="font-semibold text-emerald-600">{formatCurrency(getPaidAmount(row))}</span>,
        },
        {
            header: 'Due',
            accessor: 'balanceDue',
            render: (row) => <span className={`font-semibold ${getBalanceDue(row) > 0 ? 'text-red-600' : 'text-emerald-600'}`}>{formatCurrency(getBalanceDue(row))}</span>,
        },
        {
            header: 'Payment',
            accessor: 'paymentStatus',
            render: (row) => (
                <div className="space-y-1">
                    <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium border capitalize ${paymentColor(row.paymentStatus || 'paid')}`}>
                        {row.paymentStatus || 'paid'}
                    </span>
                    {row.paymentMethod && <p className="text-xs text-surface-400 capitalize">{row.paymentMethod.replace('_', ' ')}</p>}
                </div>
            ),
        },
        {
            header: 'Party',
            accessor: 'party',
            render: (row) => (
                <div>
                    <p>{row.vendor?.name || row.party}</p>
                    {row.partyContact && <p className="text-xs text-surface-400">{row.partyContact}</p>}
                </div>
            ),
        },
        { header: 'Date', accessor: 'date', render: (row) => formatDate(row.date) },
    ];

    const duePreview = editingPayment
        ? Math.max((editingPayment.price || 0) - (paymentForm.paymentStatus === 'paid' ? editingPayment.price || 0 : paymentForm.paymentStatus === 'unpaid' ? 0 : toAmount(paymentForm.amountPaid)), 0)
        : 0;

    return (
        <div className="space-y-4 animate-fade-in-up">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-surface-800">Transaction History</h1>
                    <p className="text-surface-500 text-sm">Animal purchase and sale records with payment status</p>
                </div>
                <div className="flex gap-2">
                    <Link to={`${prefix}/sales/purchase`} className="px-4 py-2.5 bg-accent-600 text-white rounded-xl text-sm font-semibold hover:bg-accent-700 shadow-sm">+ Purchase</Link>
                    <Link to={`${prefix}/sales/sell`} className="px-4 py-2.5 bg-primary-600 text-white rounded-xl text-sm font-semibold hover:bg-primary-700 shadow-sm">+ Sell</Link>
                </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                <div className="bg-white rounded-xl border border-surface-200 p-4 shadow-sm">
                    <p className="text-xs text-surface-500 font-medium">Sales Value</p>
                    <p className="text-lg font-bold text-surface-800 mt-1">{formatCurrency(stats.salesValue)}</p>
                </div>
                <div className="bg-white rounded-xl border border-surface-200 p-4 shadow-sm">
                    <p className="text-xs text-surface-500 font-medium">Received</p>
                    <p className="text-lg font-bold text-emerald-600 mt-1">{formatCurrency(stats.salesReceived)}</p>
                </div>
                <div className="bg-white rounded-xl border border-surface-200 p-4 shadow-sm">
                    <p className="text-xs text-surface-500 font-medium">Sales Due</p>
                    <p className={`text-lg font-bold mt-1 ${stats.salesDue > 0 ? 'text-red-600' : 'text-emerald-600'}`}>{formatCurrency(stats.salesDue)}</p>
                </div>
                <div className="bg-white rounded-xl border border-surface-200 p-4 shadow-sm">
                    <p className="text-xs text-surface-500 font-medium">Purchase Cost</p>
                    <p className="text-lg font-bold text-surface-800 mt-1">{formatCurrency(stats.purchaseCost)}</p>
                </div>
                <div className="bg-white rounded-xl border border-surface-200 p-4 shadow-sm">
                    <p className="text-xs text-surface-500 font-medium">Paid</p>
                    <p className="text-lg font-bold text-emerald-600 mt-1">{formatCurrency(stats.purchasePaid)}</p>
                </div>
                <div className="bg-white rounded-xl border border-surface-200 p-4 shadow-sm">
                    <p className="text-xs text-surface-500 font-medium">Purchase Due</p>
                    <p className={`text-lg font-bold mt-1 ${stats.purchaseDue > 0 ? 'text-red-600' : 'text-emerald-600'}`}>{formatCurrency(stats.purchaseDue)}</p>
                </div>
            </div>

            <DataTable
                columns={columns}
                data={transactions}
                loading={loading}
                searchPlaceholder="Search transactions..."
                emptyIcon="--"
                emptyTitle="No transactions"
                emptyMessage="Record your first purchase or sale."
                actions={(row) => (
                    <button onClick={() => openPaymentModal(row)} className="px-2.5 py-1 text-xs rounded-lg bg-primary-50 text-primary-600 hover:bg-primary-100 font-medium">
                        Payment
                    </button>
                )}
            />

            {editingPayment && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/40" onClick={closePaymentModal} />
                    <div className="relative w-full max-w-xl bg-white rounded-xl shadow-xl border border-surface-200 p-6">
                        <div className="flex items-start justify-between gap-4 mb-5">
                            <div>
                                <h2 className="text-lg font-bold text-surface-800">Update Payment</h2>
                                <p className="text-sm text-surface-500">{editingPayment.animalTag} - {editingPayment.type === 'sale' ? 'Sale' : 'Purchase'}</p>
                            </div>
                            <button onClick={closePaymentModal} className="text-surface-400 hover:text-surface-600">Close</button>
                        </div>

                        <form onSubmit={handlePaymentSave} className="space-y-4">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-surface-700 mb-1.5">Payment Status</label>
                                    <select value={paymentForm.paymentStatus || 'paid'} onChange={(event) => handlePaymentField('paymentStatus', event.target.value)} className="w-full px-4 py-2.5 rounded-xl border border-surface-300 bg-white text-surface-800 outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500">
                                        {paymentOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-surface-700 mb-1.5">{editingPayment.type === 'sale' ? 'Received Amount' : 'Paid Amount'} (PKR)</label>
                                    <input type="number" value={paymentForm.amountPaid || 0} onChange={(event) => handlePaymentField('amountPaid', event.target.value)} className="w-full px-4 py-2.5 rounded-xl border border-surface-300 bg-white text-surface-800 outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500" />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-surface-700 mb-1.5">Payment Method</label>
                                    <select value={paymentForm.paymentMethod || 'cash'} onChange={(event) => handlePaymentField('paymentMethod', event.target.value)} className="w-full px-4 py-2.5 rounded-xl border border-surface-300 bg-white text-surface-800 outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500">
                                        {paymentMethodOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-surface-700 mb-1.5">Payment Due Date</label>
                                    <input type="date" value={paymentForm.paymentDueDate || ''} onChange={(event) => handlePaymentField('paymentDueDate', event.target.value)} className="w-full px-4 py-2.5 rounded-xl border border-surface-300 bg-white text-surface-800 outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500" />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-surface-700 mb-1.5">{editingPayment.type === 'sale' ? 'Receipt Number' : 'Invoice Number'}</label>
                                    <input value={editingPayment.type === 'sale' ? paymentForm.receiptNumber || '' : paymentForm.invoiceNumber || ''} onChange={(event) => handlePaymentField(editingPayment.type === 'sale' ? 'receiptNumber' : 'invoiceNumber', event.target.value)} className="w-full px-4 py-2.5 rounded-xl border border-surface-300 bg-white text-surface-800 outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500" />
                                </div>
                                <div className="rounded-xl border border-surface-200 bg-surface-50 p-4">
                                    <p className="text-xs text-surface-500 font-medium">Balance After Update</p>
                                    <p className={`text-xl font-bold mt-1 ${duePreview > 0 ? 'text-red-600' : 'text-emerald-600'}`}>{formatCurrency(duePreview)}</p>
                                </div>
                            </div>

                            <div className="flex items-center gap-3 pt-4 border-t border-surface-200">
                                <button type="submit" disabled={savingPayment} className="px-5 py-2.5 bg-primary-600 text-white rounded-xl text-sm font-semibold hover:bg-primary-700 disabled:opacity-60">{savingPayment ? 'Saving...' : 'Save Payment'}</button>
                                <button type="button" onClick={closePaymentModal} className="px-5 py-2.5 border border-surface-300 text-surface-600 rounded-xl text-sm font-medium hover:bg-surface-50">Cancel</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default TransactionHistory;

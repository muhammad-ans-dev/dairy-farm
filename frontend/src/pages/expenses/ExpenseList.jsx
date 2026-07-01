/**
 * ExpenseList - Table of all expenses with payment status
 */
import { useMemo, useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import DataTable from '../../components/ui/DataTable';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import expenseService from '../../services/expenseService';
import { formatCurrency, formatDate } from '../../utils/helpers';
import { useRoutePrefix } from '../../hooks/useRoutePrefix';

const paymentColor = (status) => {
    if (status === 'paid') return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    if (status === 'partial') return 'bg-amber-50 text-amber-700 border-amber-200';
    return 'bg-red-50 text-red-700 border-red-200';
};

const paymentLabel = (status) => {
    if (status === 'partial') return 'Partial';
    if (status === 'unpaid') return 'Unpaid';
    return 'Paid';
};

const sourceLabel = (source) => ({
    inventory_purchase: 'Stock In',
    animal_purchase: 'Animal Purchase',
    animal_health: 'Health Record',
    animal_vaccination: 'Vaccination',
}[source] || 'Manual');

const ExpenseList = () => {
    const [expenses, setExpenses] = useState([]);
    const [loading, setLoading] = useState(true);
    const [deleteId, setDeleteId] = useState(null);
    const navigate = useNavigate();
    const prefix = useRoutePrefix();

    useEffect(() => {
        const fetch = async () => {
            try {
                setExpenses(await expenseService.getAll());
            } catch (e) {
                console.error(e);
            } finally {
                setLoading(false);
            }
        };
        fetch();
    }, []);

    const stats = useMemo(() => expenses.reduce(
        (summary, expense) => {
            summary.total += expense.amount || 0;
            summary.paid += expense.amountPaid || 0;
            summary.due += expense.balanceDue || 0;
            if ((expense.balanceDue || 0) > 0) summary.dueCount += 1;
            return summary;
        },
        { total: 0, paid: 0, due: 0, dueCount: 0 }
    ), [expenses]);

    const columns = [
        {
            header: 'Expense',
            accessor: 'title',
            render: (row) => (
                <div>
                    <p className="font-medium text-surface-800">{row.title}</p>
                    <div className="flex flex-wrap items-center gap-1 mt-1">
                        <span className="capitalize px-2 py-0.5 rounded-full text-xs bg-surface-100 font-medium">{row.category}</span>
                        {row.source !== 'manual' && (
                            <span className="px-2 py-0.5 rounded-full text-xs bg-primary-50 text-primary-700 font-medium">
                                {sourceLabel(row.source)}
                            </span>
                        )}
                    </div>
                </div>
            ),
        },
        {
            header: 'Vendor / Paid To',
            accessor: 'paidTo',
            render: (row) => (
                <div>
                    <p>{row.vendor?.name || row.paidTo || '-'}</p>
                    {row.invoiceNumber && <p className="text-xs text-surface-400">Invoice: {row.invoiceNumber}</p>}
                </div>
            ),
        },
        {
            header: 'Amount',
            accessor: 'amount',
            render: (row) => <span className="font-semibold text-red-600">{formatCurrency(row.amount || 0)}</span>,
        },
        {
            header: 'Paid / Advance',
            accessor: 'amountPaid',
            render: (row) => <span className="font-semibold text-emerald-600">{formatCurrency(row.amountPaid || 0)}</span>,
        },
        {
            header: 'Due',
            accessor: 'balanceDue',
            render: (row) => <span className={`font-semibold ${(row.balanceDue || 0) > 0 ? 'text-red-600' : 'text-emerald-600'}`}>{formatCurrency(row.balanceDue || 0)}</span>,
        },
        {
            header: 'Payment',
            accessor: 'paymentStatus',
            render: (row) => (
                <div className="space-y-1">
                    <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium border ${paymentColor(row.paymentStatus)}`}>
                        {paymentLabel(row.paymentStatus)}
                    </span>
                    {row.paymentMethod && <p className="text-xs text-surface-400 capitalize">{row.paymentMethod.replace('_', ' ')}</p>}
                </div>
            ),
        },
        { header: 'Date', accessor: 'date', render: (row) => formatDate(row.date) },
    ];

    const handleDelete = async () => {
        if (!deleteId) return;
        try {
            await expenseService.delete(deleteId);
            setExpenses((prev) => prev.filter((expense) => expense._id !== deleteId));
            toast.success('Expense deleted');
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to delete expense');
        } finally {
            setDeleteId(null);
        }
    };

    return (
        <div className="space-y-4 animate-fade-in-up">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-surface-800">Expenses</h1>
                    <p className="text-surface-500 text-sm">Track farm costs, advance payments, and vendor dues</p>
                </div>
                <div className="flex gap-2">
                    <Link to={`${prefix}/expenses/add`} className="px-4 py-2.5 bg-primary-600 text-white rounded-xl text-sm font-semibold hover:bg-primary-700 shadow-sm">+ Add Expense</Link>
                    <Link to={`${prefix}/expenses/reports`} className="px-4 py-2.5 border border-surface-300 text-surface-600 rounded-xl text-sm font-medium hover:bg-surface-50">Reports</Link>
                </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div className="bg-white rounded-xl border border-surface-200 p-4 shadow-sm">
                    <p className="text-xs text-surface-500 font-medium">Total Expenses</p>
                    <p className="text-xl font-bold text-surface-800 mt-1">{formatCurrency(stats.total)}</p>
                </div>
                <div className="bg-white rounded-xl border border-surface-200 p-4 shadow-sm">
                    <p className="text-xs text-surface-500 font-medium">Paid / Advance</p>
                    <p className="text-xl font-bold text-emerald-600 mt-1">{formatCurrency(stats.paid)}</p>
                </div>
                <div className="bg-white rounded-xl border border-surface-200 p-4 shadow-sm">
                    <p className="text-xs text-surface-500 font-medium">Balance Due</p>
                    <p className={`text-xl font-bold mt-1 ${stats.due > 0 ? 'text-red-600' : 'text-emerald-600'}`}>{formatCurrency(stats.due)}</p>
                </div>
                <div className="bg-white rounded-xl border border-surface-200 p-4 shadow-sm">
                    <p className="text-xs text-surface-500 font-medium">Due Records</p>
                    <p className="text-xl font-bold text-surface-800 mt-1">{stats.dueCount}</p>
                </div>
            </div>

            <DataTable
                columns={columns}
                data={expenses}
                loading={loading}
                searchPlaceholder="Search expenses..."
                emptyIcon="--"
                emptyTitle="No expenses recorded"
                emptyMessage="Start tracking your farm expenses."
                actions={(row) => (
                    <div className="flex items-center gap-2 justify-end">
                        <button onClick={() => navigate(`${prefix}/expenses/edit/${row._id}`)} className="px-2.5 py-1 text-xs rounded-lg bg-accent-50 text-accent-600 hover:bg-accent-100 font-medium">Edit</button>
                        {row.source === 'manual' && (
                            <button onClick={() => setDeleteId(row._id)} className="px-2.5 py-1 text-xs rounded-lg bg-red-50 text-red-600 hover:bg-red-100 font-medium">Delete</button>
                        )}
                    </div>
                )}
            />
            <ConfirmDialog isOpen={!!deleteId} onClose={() => setDeleteId(null)} onConfirm={handleDelete} title="Delete Expense?" message="Manual expenses will be removed. Synced expenses cannot be deleted from here." />
        </div>
    );
};

export default ExpenseList;

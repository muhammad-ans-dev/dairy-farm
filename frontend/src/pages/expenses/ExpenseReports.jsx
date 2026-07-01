/**
 * ExpenseReports — Pie chart + monthly trend chart for expenses
 */
import { useState, useEffect } from 'react';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import ChartCard from '../../components/ui/ChartCard';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import ReportExportActions from '../../components/ui/ReportExportActions';
import reportService from '../../services/reportService';
import { formatCurrency, formatDate } from '../../utils/helpers';

const periodOptions = [
    { value: 'this_month', label: 'This Month' },
    { value: 'last_month', label: 'Last Month' },
    { value: 'next_month', label: 'Next Month Forecast' },
    { value: 'this_year', label: 'This Year' },
    { value: 'last_year', label: 'Last Year' },
    { value: 'next_year', label: 'Next Year Forecast' },
];

const ExpenseReports = () => {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [period, setPeriod] = useState('this_year');

    useEffect(() => {
        let isMounted = true;
        const fetch = async () => {
            setLoading(true);
            try {
                const report = await reportService.getExpenseReport({ period });
                if (isMounted) setData(report);
            }
            catch (e) { console.error(e); }
            finally { if (isMounted) setLoading(false); }
        };
        fetch();
        return () => { isMounted = false; };
    }, [period]);

    if (loading) return <LoadingSpinner fullPage />;

    const categoryRows = data?.byCategory || [];
    const monthlyRows = data?.monthlyData || [];
    const sourceRows = data?.bySource || [];
    const statusRows = data?.byStatus || [];
    const dueRows = data?.recentDueExpenses || [];
    const summary = [
        { label: 'Total Expenses', value: formatCurrency(data?.totalExpenses || 0) },
        { label: 'Paid', value: formatCurrency(data?.totalPaid || 0) },
        { label: 'Balance Due', value: formatCurrency(data?.totalDue || 0) },
    ];
    const categoryColumns = [
        { header: 'Category', key: 'name' },
        { header: 'Amount', value: (row) => row.value || 0 },
        { header: 'Paid', value: (row) => row.paid || 0 },
        { header: 'Due', value: (row) => row.due || 0 },
    ];
    const monthlyColumns = [
        { header: 'Month', key: 'month' },
        { header: 'Type', value: (row) => row.forecast ? 'Forecast' : 'Actual' },
        { header: 'Expenses', value: (row) => row.expenses || 0 },
        { header: 'Paid', value: (row) => row.expensePaid || 0 },
        { header: 'Due', value: (row) => row.expenseDue || 0 },
    ];
    const sourceColumns = [
        { header: 'Source', key: 'label' },
        { header: 'Records', key: 'count' },
        { header: 'Amount', value: (row) => row.amount || 0 },
        { header: 'Paid', value: (row) => row.paid || 0 },
        { header: 'Due', value: (row) => row.due || 0 },
    ];
    const csvRows = [
        ...categoryRows.map((row) => ({ section: 'Category', label: row.name, amount: row.value || 0, paid: row.paid || 0, due: row.due || 0 })),
        ...monthlyRows.map((row) => ({ section: 'Monthly', label: row.month, amount: row.expenses || 0, paid: row.expensePaid || 0, due: row.expenseDue || 0 })),
        ...sourceRows.map((row) => ({ section: 'Source', label: row.label, amount: row.amount || 0, paid: row.paid || 0, due: row.due || 0 })),
    ];
    const csvColumns = [
        { header: 'Section', key: 'section' },
        { header: 'Category / Month', key: 'label' },
        { header: 'Amount', key: 'amount' },
        { header: 'Paid', key: 'paid' },
        { header: 'Due', key: 'due' },
    ];

    return (
        <div className="space-y-6 animate-fade-in-up">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-surface-800">Expense Reports</h1>
                    <p className="text-surface-500 text-sm">
                        Expense value, paid amount, and due balance for {data?.period?.label || 'selected period'}
                    </p>
                </div>
                <div className="flex flex-wrap gap-2">
                    <select
                        value={period}
                        onChange={(event) => setPeriod(event.target.value)}
                        className="px-3 py-2 rounded-xl border border-surface-300 bg-white text-sm font-medium text-surface-700"
                    >
                        {periodOptions.map((option) => (
                            <option key={option.value} value={option.value}>{option.label}</option>
                        ))}
                    </select>
                    <ReportExportActions
                        reportTitle="Expense Report"
                        reportSubtitle={`Expense category, source, paid, and due report - ${data?.period?.label || ''}`}
                        summary={summary}
                        sections={[
                            { title: 'Expense By Category', columns: categoryColumns, rows: categoryRows },
                            { title: 'Monthly Expenses', columns: monthlyColumns, rows: monthlyRows },
                            { title: 'Expense By Source', columns: sourceColumns, rows: sourceRows },
                        ]}
                        csvFilename="expense-report"
                        csvColumns={csvColumns}
                        csvRows={csvRows}
                    />
                </div>
            </div>
            {data?.period?.isForecast && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3">
                    <p className="text-sm font-semibold text-amber-800">Forecast view</p>
                    <p className="text-xs text-amber-700 mt-1">
                        These numbers are estimated from recent completed months. They are planning values, not confirmed expenses.
                    </p>
                </div>
            )}

            {/* Totals */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-5">
                    <p className="text-surface-500 text-sm">Total Expenses</p>
                    <p className="text-3xl font-bold text-red-600">{formatCurrency(data?.totalExpenses || 0)}</p>
                </div>
                <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-5">
                    <p className="text-surface-500 text-sm">Paid</p>
                    <p className="text-3xl font-bold text-emerald-600">{formatCurrency(data?.totalPaid || 0)}</p>
                </div>
                <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-5">
                    <p className="text-surface-500 text-sm">Balance Due</p>
                    <p className={`text-3xl font-bold ${(data?.totalDue || 0) > 0 ? 'text-red-600' : 'text-emerald-600'}`}>{formatCurrency(data?.totalDue || 0)}</p>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Pie Chart */}
                <ChartCard title="Expense Distribution" subtitle="By category">
                    <ResponsiveContainer width="100%" height={280}>
                        <PieChart>
                            <Pie data={data?.byCategory || []} cx="50%" cy="50%" innerRadius={60} outerRadius={100} paddingAngle={5} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                                {categoryRows.map((entry, i) => (
                                    <Cell key={i} fill={entry.color} />
                                ))}
                            </Pie>
                            <Tooltip formatter={(val) => formatCurrency(val)} />
                        </PieChart>
                    </ResponsiveContainer>
                </ChartCard>

                {/* Monthly Trend */}
                <ChartCard title="Monthly Expenses" subtitle={data?.period?.label || 'Selected period'}>
                    <ResponsiveContainer width="100%" height={280}>
                        <BarChart data={monthlyRows}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                            <XAxis dataKey="month" tick={{ fontSize: 11 }} stroke="#94a3b8" />
                            <YAxis tick={{ fontSize: 11 }} stroke="#94a3b8" />
                            <Tooltip formatter={(val) => formatCurrency(val)} contentStyle={{ borderRadius: 12, border: 'none' }} />
                            <Bar dataKey="expenses" fill="#ef4444" name="Expenses" radius={[6, 6, 0, 0]} />
                            <Bar dataKey="expensePaid" fill="#10b981" name="Paid" radius={[6, 6, 0, 0]} />
                            <Bar dataKey="expenseDue" fill="#f59e0b" name="Due" radius={[6, 6, 0, 0]} />
                        </BarChart>
                    </ResponsiveContainer>
                </ChartCard>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white rounded-xl shadow-sm border border-surface-200 overflow-hidden">
                    <div className="p-4 border-b border-surface-100">
                        <h2 className="text-base font-bold text-surface-800">Category Data</h2>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead className="bg-surface-50 border-b border-surface-200">
                                <tr>
                                    <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Category</th>
                                    <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Amount</th>
                                    <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Paid</th>
                                    <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Due</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-surface-100">
                                {categoryRows.length === 0 ? (
                                    <tr><td colSpan={4} className="px-4 py-8 text-center text-surface-400">No expense category data found</td></tr>
                                ) : categoryRows.map((row) => (
                                    <tr key={row.name}>
                                        <td className="px-4 py-3 text-surface-700">{row.name}</td>
                                        <td className="px-4 py-3 text-red-600 font-semibold">{formatCurrency(row.value || 0)}</td>
                                        <td className="px-4 py-3 text-emerald-600 font-semibold">{formatCurrency(row.paid || 0)}</td>
                                        <td className="px-4 py-3 text-amber-600 font-semibold">{formatCurrency(row.due || 0)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
                <div className="bg-white rounded-xl shadow-sm border border-surface-200 overflow-hidden">
                    <div className="p-4 border-b border-surface-100">
                        <h2 className="text-base font-bold text-surface-800">Monthly Data</h2>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead className="bg-surface-50 border-b border-surface-200">
                                <tr>
                                    <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Month</th>
                                    <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Expenses</th>
                                    <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Paid</th>
                                    <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Due</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-surface-100">
                                {monthlyRows.length === 0 ? (
                                    <tr><td colSpan={4} className="px-4 py-8 text-center text-surface-400">No monthly expense data found</td></tr>
                                ) : monthlyRows.map((row) => (
                                    <tr key={row.month}>
                                        <td className="px-4 py-3 text-surface-700">{row.month}</td>
                                        <td className="px-4 py-3 text-red-600 font-semibold">{formatCurrency(row.expenses || 0)}</td>
                                        <td className="px-4 py-3 text-emerald-600 font-semibold">{formatCurrency(row.expensePaid || 0)}</td>
                                        <td className="px-4 py-3 text-amber-600 font-semibold">{formatCurrency(row.expenseDue || 0)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white rounded-xl shadow-sm border border-surface-200 overflow-hidden">
                    <div className="p-4 border-b border-surface-100">
                        <h2 className="text-base font-bold text-surface-800">Expense Source</h2>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead className="bg-surface-50 border-b border-surface-200">
                                <tr>
                                    <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Source</th>
                                    <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Records</th>
                                    <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Amount</th>
                                    <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Due</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-surface-100">
                                {sourceRows.length === 0 ? (
                                    <tr><td colSpan={4} className="px-4 py-8 text-center text-surface-400">No source data found</td></tr>
                                ) : sourceRows.map((row) => (
                                    <tr key={row.source}>
                                        <td className="px-4 py-3 text-surface-700">{row.label}</td>
                                        <td className="px-4 py-3 text-surface-500">{row.count || 0}</td>
                                        <td className="px-4 py-3 text-red-600 font-semibold">{formatCurrency(row.amount || 0)}</td>
                                        <td className="px-4 py-3 text-amber-600 font-semibold">{formatCurrency(row.due || 0)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
                <div className="bg-white rounded-xl shadow-sm border border-surface-200 overflow-hidden">
                    <div className="p-4 border-b border-surface-100">
                        <h2 className="text-base font-bold text-surface-800">Payment Status</h2>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead className="bg-surface-50 border-b border-surface-200">
                                <tr>
                                    <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Status</th>
                                    <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Records</th>
                                    <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Amount</th>
                                    <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Due</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-surface-100">
                                {statusRows.length === 0 ? (
                                    <tr><td colSpan={4} className="px-4 py-8 text-center text-surface-400">No payment status data found</td></tr>
                                ) : statusRows.map((row) => (
                                    <tr key={row.status}>
                                        <td className="px-4 py-3 text-surface-700">{row.label}</td>
                                        <td className="px-4 py-3 text-surface-500">{row.count || 0}</td>
                                        <td className="px-4 py-3 text-red-600 font-semibold">{formatCurrency(row.amount || 0)}</td>
                                        <td className="px-4 py-3 text-amber-600 font-semibold">{formatCurrency(row.due || 0)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
            {dueRows.length > 0 && (
                <div className="bg-white rounded-xl shadow-sm border border-surface-200 overflow-hidden">
                    <div className="p-4 border-b border-surface-100">
                        <h2 className="text-base font-bold text-surface-800">Recent Due Expenses</h2>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead className="bg-surface-50 border-b border-surface-200">
                                <tr>
                                    <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Expense</th>
                                    <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Vendor</th>
                                    <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Date</th>
                                    <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Due</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-surface-100">
                                {dueRows.map((row) => (
                                    <tr key={row._id}>
                                        <td className="px-4 py-3 text-surface-700">{row.title}</td>
                                        <td className="px-4 py-3 text-surface-500">{row.vendor?.name || row.paidTo || '-'}</td>
                                        <td className="px-4 py-3 text-surface-500">{formatDate(row.paymentDueDate || row.date)}</td>
                                        <td className="px-4 py-3 text-amber-600 font-semibold">{formatCurrency(row.balanceDue || 0)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ExpenseReports;

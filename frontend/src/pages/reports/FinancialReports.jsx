/**
 * FinancialReports - Overall revenue, expense, and profit summary
 */
import { useEffect, useState } from 'react';
import {
    Bar,
    BarChart,
    CartesianGrid,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';
import ChartCard from '../../components/ui/ChartCard';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import ReportExportActions from '../../components/ui/ReportExportActions';
import reportService from '../../services/reportService';
import { formatCurrency } from '../../utils/helpers';

const periodOptions = [
    { value: 'this_month', label: 'This Month' },
    { value: 'last_month', label: 'Last Month' },
    { value: 'next_month', label: 'Next Month Forecast' },
    { value: 'this_year', label: 'This Year' },
    { value: 'last_year', label: 'Last Year' },
    { value: 'next_year', label: 'Next Year Forecast' },
];

const FinancialReports = () => {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [period, setPeriod] = useState('this_year');

    useEffect(() => {
        let isMounted = true;
        const fetch = async () => {
            setLoading(true);
            try {
                const report = await reportService.getFinancialReport({ period });
                if (isMounted) setData(report);
            } catch (error) {
                console.error(error);
            } finally {
                if (isMounted) setLoading(false);
            }
        };
        fetch();
        return () => { isMounted = false; };
    }, [period]);

    if (loading) return <LoadingSpinner fullPage />;

    const profit = data?.profit || 0;
    const cashResult = data?.cashResult || 0;
    const isProfit = profit >= 0;
    const isCashPositive = cashResult >= 0;
    const rows = [
        { metric: 'Sales Value', type: 'Sales', amount: data?.totalRevenue || 0 },
        { metric: 'Received Cash', type: 'Cash In', amount: data?.totalReceived || 0 },
        { metric: 'Sales Due', type: 'Receivable', amount: data?.totalDue || 0 },
        { metric: 'Total Expenses', type: 'Expense', amount: data?.totalExpenses || 0 },
        { metric: 'Expenses Paid', type: 'Cash Out', amount: data?.totalExpensesPaid || 0 },
        { metric: 'Expense Due', type: 'Payable', amount: data?.totalExpensesDue || 0 },
        { metric: isProfit ? 'Net Profit' : 'Net Loss', type: 'Result', amount: Math.abs(profit) },
        { metric: isCashPositive ? 'Cash Surplus' : 'Cash Shortfall', type: 'Cash Result', amount: Math.abs(cashResult) },
    ];
    const chartRows = data?.monthlyData || [];
    const summary = [
        { label: 'Sales Value', value: formatCurrency(data?.totalRevenue || 0) },
        { label: 'Received Cash', value: formatCurrency(data?.totalReceived || 0) },
        { label: 'Total Expenses', value: formatCurrency(data?.totalExpenses || 0) },
        { label: isProfit ? 'Net Profit' : 'Net Loss', value: formatCurrency(Math.abs(profit)) },
        { label: isCashPositive ? 'Cash Surplus' : 'Cash Shortfall', value: formatCurrency(Math.abs(cashResult)) },
    ];
    const columns = [
        { header: 'Metric', key: 'metric' },
        { header: 'Type', key: 'type' },
        { header: 'Amount', value: (row) => row.amount || 0 },
    ];
    const monthlyColumns = [
        { header: 'Month', key: 'month' },
        { header: 'Type', value: (row) => row.forecast ? 'Forecast' : 'Actual' },
        { header: 'Sales Value', value: (row) => row.sales || 0 },
        { header: 'Received Cash', value: (row) => row.received || 0 },
        { header: 'Expenses', value: (row) => row.expenses || 0 },
        { header: 'Expenses Paid', value: (row) => row.expensePaid || 0 },
        { header: 'Net Profit/Loss', value: (row) => row.profit || 0 },
        { header: 'Cash Result', value: (row) => row.cashResult || 0 },
    ];

    return (
        <div className="space-y-6 animate-fade-in-up">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-surface-800">Financial Summary</h1>
                    <p className="text-surface-500 text-sm">
                        Sales, received cash, expenses, and net result for {data?.period?.label || 'selected period'}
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
                        reportTitle="Financial Summary Report"
                        reportSubtitle={`Sales, expenses, profit, and cash result - ${data?.period?.label || ''}`}
                        summary={summary}
                        sections={[
                            { title: 'Financial Breakdown', columns, rows },
                            { title: 'Monthly Financial Flow', columns: monthlyColumns, rows: chartRows },
                        ]}
                        csvFilename="financial-summary-report"
                        csvColumns={columns}
                        csvRows={rows}
                    />
                </div>
            </div>
            {data?.period?.isForecast && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3">
                    <p className="text-sm font-semibold text-amber-800">Forecast view</p>
                    <p className="text-xs text-amber-700 mt-1">
                        These numbers are estimated from recent completed months. They are planning values, not confirmed financial records.
                    </p>
                </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-5">
                    <p className="text-surface-500 text-sm">Sales Value</p>
                    <p className="text-3xl font-bold text-emerald-600">{formatCurrency(data?.totalRevenue || 0)}</p>
                </div>
                <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-5">
                    <p className="text-surface-500 text-sm">Received Cash</p>
                    <p className="text-3xl font-bold text-primary-600">{formatCurrency(data?.totalReceived || 0)}</p>
                </div>
                <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-5">
                    <p className="text-surface-500 text-sm">Total Expenses</p>
                    <p className="text-3xl font-bold text-red-600">{formatCurrency(data?.totalExpenses || 0)}</p>
                </div>
                <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-5">
                    <p className="text-surface-500 text-sm">Net {isProfit ? 'Profit' : 'Loss'}</p>
                    <p className={`text-3xl font-bold ${isProfit ? 'text-emerald-600' : 'text-red-600'}`}>
                        {formatCurrency(Math.abs(profit))}
                    </p>
                </div>
            </div>

            <ChartCard title="Monthly Financial Flow" subtitle={data?.period?.label || 'Selected period'}>
                <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={chartRows}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis dataKey="month" tick={{ fontSize: 11 }} stroke="#94a3b8" />
                        <YAxis tick={{ fontSize: 11 }} stroke="#94a3b8" />
                        <Tooltip formatter={(value) => formatCurrency(value)} contentStyle={{ borderRadius: 12, border: 'none' }} />
                        <Bar dataKey="sales" fill="#10b981" name="Sales Value" radius={[6, 6, 0, 0]} />
                        <Bar dataKey="received" fill="#3b82f6" name="Received Cash" radius={[6, 6, 0, 0]} />
                        <Bar dataKey="expenses" fill="#ef4444" name="Expenses" radius={[6, 6, 0, 0]} />
                    </BarChart>
                </ResponsiveContainer>
            </ChartCard>

            <div className="bg-white rounded-xl shadow-sm border border-surface-200 overflow-hidden">
                <div className="p-4 border-b border-surface-100">
                    <h2 className="text-base font-bold text-surface-800">Financial Breakdown</h2>
                    <p className="text-xs text-surface-500 mt-1">Same data used for CSV and PDF export</p>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead className="bg-surface-50 border-b border-surface-200">
                            <tr>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Metric</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Type</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Amount</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-surface-100">
                            {rows.map((row) => (
                                <tr key={row.metric}>
                                    <td className="px-4 py-3 text-surface-700">{row.metric}</td>
                                    <td className="px-4 py-3 text-surface-500">{row.type}</td>
                                    <td className={`px-4 py-3 font-semibold ${
                                        ['Expense', 'Cash Out', 'Payable'].includes(row.type) ||
                                        (!isProfit && row.type === 'Result') ||
                                        (!isCashPositive && row.type === 'Cash Result')
                                            ? 'text-red-600'
                                            : 'text-emerald-600'
                                    }`}>
                                        {formatCurrency(row.amount || 0)}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default FinancialReports;

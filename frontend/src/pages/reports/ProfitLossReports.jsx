/**
 * ProfitLossReports - Sales value, expenses, profit, and cash result.
 */
import { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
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

const ProfitLossReports = () => {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [period, setPeriod] = useState('this_year');

    useEffect(() => {
        let isMounted = true;
        const fetch = async () => {
            setLoading(true);
            try {
                const report = await reportService.getProfitLossReport({ period });
                if (isMounted) setData(report);
            } catch (e) {
                console.error(e);
            } finally {
                if (isMounted) setLoading(false);
            }
        };
        fetch();
        return () => { isMounted = false; };
    }, [period]);

    if (loading) return <LoadingSpinner fullPage />;

    const netProfit = data?.netProfit || 0;
    const cashResult = data?.cashResult || 0;
    const isProfit = netProfit >= 0;
    const isCashPositive = cashResult >= 0;
    const monthlyRows = data?.monthlyData || [];
    const summary = [
        { label: 'Sales Value', value: formatCurrency(data?.totalRevenue || 0) },
        { label: 'Received Cash', value: formatCurrency(data?.totalReceived || 0) },
        { label: 'Sales Due', value: formatCurrency(data?.totalDue || 0) },
        { label: 'Expenses', value: formatCurrency(data?.totalExpenses || 0) },
        { label: isProfit ? 'Net Profit' : 'Net Loss', value: formatCurrency(Math.abs(netProfit)) },
        { label: isCashPositive ? 'Cash Surplus' : 'Cash Shortfall', value: formatCurrency(Math.abs(cashResult)) },
    ];
    const columns = [
        { header: 'Month', key: 'month' },
        { header: 'Type', value: (row) => row.forecast ? 'Forecast' : 'Actual' },
        { header: 'Sales Value', value: (row) => row.sales || 0 },
        { header: 'Received Cash', value: (row) => row.received || 0 },
        { header: 'Sales Due', value: (row) => row.due || 0 },
        { header: 'Expenses', value: (row) => row.expenses || 0 },
        { header: 'Expense Paid', value: (row) => row.expensePaid || 0 },
        { header: 'Expense Due', value: (row) => row.expenseDue || 0 },
        { header: 'Profit / Loss', value: (row) => row.profit || 0 },
        { header: 'Cash Result', value: (row) => row.cashResult || 0 },
    ];

    return (
        <div className="space-y-6 animate-fade-in-up">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-surface-800">Profit & Loss Report</h1>
                    <p className="text-surface-500 text-sm">
                        Sales value, expenses, profit, and cash result for {data?.period?.label || 'selected period'}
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
                        reportTitle="Profit and Loss Report"
                        reportSubtitle={`Sales value, expenses, profit, and cash result - ${data?.period?.label || ''}`}
                        summary={summary}
                        sections={[{ title: 'Monthly Profit and Loss', columns, rows: monthlyRows }]}
                        csvFilename="profit-loss-report"
                        csvColumns={columns}
                        csvRows={monthlyRows}
                    />
                </div>
            </div>

            {data?.period?.isForecast && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3">
                    <p className="text-sm font-semibold text-amber-800">Forecast view</p>
                    <p className="text-xs text-amber-700 mt-1">
                        These are estimated planning values from recent completed months, not confirmed financial records.
                    </p>
                </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 xl:grid-cols-6 gap-4">
                <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-5">
                    <p className="text-surface-500 text-sm">Sales Value</p>
                    <p className="text-2xl font-bold text-emerald-600">{formatCurrency(data?.totalRevenue || 0)}</p>
                </div>
                <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-5">
                    <p className="text-surface-500 text-sm">Received Cash</p>
                    <p className="text-2xl font-bold text-primary-600">{formatCurrency(data?.totalReceived || 0)}</p>
                </div>
                <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-5">
                    <p className="text-surface-500 text-sm">Sales Due</p>
                    <p className={`text-2xl font-bold ${(data?.totalDue || 0) > 0 ? 'text-amber-600' : 'text-emerald-600'}`}>{formatCurrency(data?.totalDue || 0)}</p>
                </div>
                <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-5">
                    <p className="text-surface-500 text-sm">Expenses</p>
                    <p className="text-2xl font-bold text-red-600">{formatCurrency(data?.totalExpenses || 0)}</p>
                </div>
                <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-5">
                    <p className="text-surface-500 text-sm">Net {isProfit ? 'Profit' : 'Loss'}</p>
                    <p className={`text-2xl font-bold ${isProfit ? 'text-emerald-600' : 'text-red-600'}`}>{formatCurrency(Math.abs(netProfit))}</p>
                </div>
                <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-5">
                    <p className="text-surface-500 text-sm">{isCashPositive ? 'Cash Surplus' : 'Cash Shortfall'}</p>
                    <p className={`text-2xl font-bold ${isCashPositive ? 'text-emerald-600' : 'text-red-600'}`}>{formatCurrency(Math.abs(cashResult))}</p>
                </div>
            </div>

            <ChartCard title="Profit and Cash Flow" subtitle={data?.period?.label || 'Selected period'}>
                <ResponsiveContainer width="100%" height={320}>
                    <BarChart data={monthlyRows}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis dataKey="month" tick={{ fontSize: 11 }} stroke="#94a3b8" />
                        <YAxis tick={{ fontSize: 11 }} stroke="#94a3b8" />
                        <Tooltip formatter={(val) => formatCurrency(val)} contentStyle={{ borderRadius: 12, border: 'none' }} />
                        <Legend />
                        <Bar dataKey="sales" fill="#10b981" name="Sales Value" radius={[6, 6, 0, 0]} />
                        <Bar dataKey="expenses" fill="#ef4444" name="Expenses" radius={[6, 6, 0, 0]} />
                        <Bar dataKey="profit" fill="#0f766e" name="Net Profit / Loss" radius={[6, 6, 0, 0]} />
                        <Bar dataKey="cashResult" fill="#3b82f6" name="Cash Result" radius={[6, 6, 0, 0]} />
                    </BarChart>
                </ResponsiveContainer>
            </ChartCard>

            <div className="bg-white rounded-xl shadow-sm border border-surface-200 overflow-hidden">
                <div className="p-4 border-b border-surface-100">
                    <h2 className="text-base font-bold text-surface-800">Monthly Profit and Loss Data</h2>
                    <p className="text-xs text-surface-500 mt-1">Same data used for CSV and PDF export.</p>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead className="bg-surface-50 border-b border-surface-200">
                            <tr>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Month</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Sales</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Received</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Due</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Expenses</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Profit / Loss</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Cash Result</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-surface-100">
                            {monthlyRows.length === 0 ? (
                                <tr><td colSpan={7} className="px-4 py-8 text-center text-surface-400">No profit and loss data found</td></tr>
                            ) : monthlyRows.map((row) => {
                                const rowProfit = row.profit || 0;
                                const rowCash = row.cashResult || 0;
                                return (
                                    <tr key={row.key || row.month}>
                                        <td className="px-4 py-3 text-surface-700">{row.month}</td>
                                        <td className="px-4 py-3 text-emerald-600 font-semibold">{formatCurrency(row.sales || 0)}</td>
                                        <td className="px-4 py-3 text-primary-600 font-semibold">{formatCurrency(row.received || 0)}</td>
                                        <td className="px-4 py-3 text-amber-600 font-semibold">{formatCurrency(row.due || 0)}</td>
                                        <td className="px-4 py-3 text-red-600 font-semibold">{formatCurrency(row.expenses || 0)}</td>
                                        <td className={`px-4 py-3 font-semibold ${rowProfit >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                                            {formatCurrency(Math.abs(rowProfit))}
                                        </td>
                                        <td className={`px-4 py-3 font-semibold ${rowCash >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                                            {formatCurrency(Math.abs(rowCash))}
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default ProfitLossReports;

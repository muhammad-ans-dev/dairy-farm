/**
 * SalesReports — Sales trend charts
 */
import { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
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

const SalesReports = () => {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [period, setPeriod] = useState('this_year');

    useEffect(() => {
        let isMounted = true;
        const fetch = async () => {
            setLoading(true);
            try {
                const report = await reportService.getSalesReport({ period });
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

    const monthlyRows = data?.monthlyData || [];
    const summary = [
        { label: 'Sales Value', value: formatCurrency(data?.totalSales || 0) },
        { label: 'Received', value: formatCurrency(data?.totalReceived || 0) },
        { label: 'Sales Due', value: formatCurrency(data?.totalDue || 0) },
        { label: 'Orders / Animals', value: `${data?.totalOrders || 0} / ${data?.totalAnimalSales || 0}` },
    ];
    const columns = [
        { header: 'Month', key: 'month' },
        { header: 'Type', value: (row) => row.forecast ? 'Forecast' : 'Actual' },
        { header: 'Sales Value', value: (row) => row.sales || 0 },
        { header: 'Received', value: (row) => row.received || 0 },
        { header: 'Due', value: (row) => row.due || 0 },
    ];

    return (
        <div className="space-y-6 animate-fade-in-up">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-surface-800">Sales Reports</h1>
                    <p className="text-surface-500 text-sm">
                        Delivered sales value, received cash, and due amount for {data?.period?.label || 'selected period'}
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
                        reportTitle="Sales Report"
                        reportSubtitle={`Delivered sales value, received amount, and due amount - ${data?.period?.label || ''}`}
                        summary={summary}
                        sections={[{ title: 'Monthly Sales', columns, rows: monthlyRows }]}
                        csvFilename="sales-report"
                        csvColumns={columns}
                        csvRows={monthlyRows}
                    />
                </div>
            </div>
            {data?.period?.isForecast && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3">
                    <p className="text-sm font-semibold text-amber-800">Forecast view</p>
                    <p className="text-xs text-amber-700 mt-1">
                        These numbers are estimated from recent completed months. They are planning values, not confirmed sales.
                    </p>
                </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-5">
                    <p className="text-surface-500 text-sm">Sales Value</p>
                    <p className="text-3xl font-bold text-primary-600">{formatCurrency(data?.totalSales || 0)}</p>
                </div>
                <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-5">
                    <p className="text-surface-500 text-sm">Received</p>
                    <p className="text-3xl font-bold text-emerald-600">{formatCurrency(data?.totalReceived || 0)}</p>
                </div>
                <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-5">
                    <p className="text-surface-500 text-sm">Sales Due</p>
                    <p className={`text-3xl font-bold ${(data?.totalDue || 0) > 0 ? 'text-red-600' : 'text-emerald-600'}`}>{formatCurrency(data?.totalDue || 0)}</p>
                </div>
                <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-5">
                    <p className="text-surface-500 text-sm">Orders / Animals</p>
                    <p className="text-3xl font-bold text-accent-600">{data?.totalOrders || 0} / {data?.totalAnimalSales || 0}</p>
                </div>
            </div>
            <ChartCard title="Monthly Sales Value" subtitle={data?.period?.label || 'Selected period'}>
                <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={monthlyRows}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis dataKey="month" tick={{ fontSize: 11 }} stroke="#94a3b8" />
                        <YAxis tick={{ fontSize: 11 }} stroke="#94a3b8" />
                        <Tooltip formatter={(val) => formatCurrency(val)} contentStyle={{ borderRadius: 12, border: 'none' }} />
                        <Bar dataKey="sales" fill="#10b981" name="Sales Value" radius={[6, 6, 0, 0]} />
                        <Bar dataKey="received" fill="#3b82f6" name="Received" radius={[6, 6, 0, 0]} />
                        <Bar dataKey="due" fill="#ef4444" name="Due" radius={[6, 6, 0, 0]} />
                    </BarChart>
                </ResponsiveContainer>
            </ChartCard>
            <div className="bg-white rounded-xl shadow-sm border border-surface-200 overflow-hidden">
                <div className="p-4 border-b border-surface-100">
                    <h2 className="text-base font-bold text-surface-800">Monthly Sales Data</h2>
                    <p className="text-xs text-surface-500 mt-1">Same data used for CSV and PDF export</p>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead className="bg-surface-50 border-b border-surface-200">
                            <tr>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Month</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Type</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Sales</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Received</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Due</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-surface-100">
                            {monthlyRows.length === 0 ? (
                                <tr><td colSpan={5} className="px-4 py-8 text-center text-surface-400">No sales data found</td></tr>
                            ) : monthlyRows.map((row) => (
                                <tr key={row.month}>
                                    <td className="px-4 py-3 text-surface-700">{row.month}</td>
                                    <td className="px-4 py-3 text-surface-500">{row.forecast ? 'Forecast' : 'Actual'}</td>
                                    <td className="px-4 py-3 text-surface-700">{formatCurrency(row.sales || 0)}</td>
                                    <td className="px-4 py-3 text-emerald-600 font-semibold">{formatCurrency(row.received || 0)}</td>
                                    <td className="px-4 py-3 text-red-600 font-semibold">{formatCurrency(row.due || 0)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default SalesReports;

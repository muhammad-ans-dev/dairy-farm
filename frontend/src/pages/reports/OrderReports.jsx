/**
 * OrderReports - Order status, payment status, and delivery sync summary.
 */
import { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import ChartCard from '../../components/ui/ChartCard';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import ReportExportActions from '../../components/ui/ReportExportActions';
import reportService from '../../services/reportService';
import { formatCurrency, formatDate } from '../../utils/helpers';

const periodOptions = [
    { value: 'this_month', label: 'This Month' },
    { value: 'last_month', label: 'Last Month' },
    { value: 'this_year', label: 'This Year' },
    { value: 'last_year', label: 'Last Year' },
];

const OrderReports = () => {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [period, setPeriod] = useState('this_month');

    useEffect(() => {
        let isMounted = true;
        const fetchReport = async () => {
            setLoading(true);
            try {
                const report = await reportService.getOrderReport({ period });
                if (isMounted) setData(report);
            } catch (error) {
                console.error(error);
            } finally {
                if (isMounted) setLoading(false);
            }
        };
        fetchReport();
        return () => { isMounted = false; };
    }, [period]);

    if (loading) return <LoadingSpinner fullPage />;

    const summaryData = data?.summary || {};
    const monthlyRows = data?.monthlyData || [];
    const paymentStatusRows = data?.paymentStatusRows || [];
    const recentOrders = data?.recentOrders || [];
    const summary = [
        { label: 'Total Orders', value: summaryData.totalOrders || 0 },
        { label: 'Order Value', value: formatCurrency(summaryData.orderValue || summaryData.salesValue || 0) },
        { label: 'Delivered Orders', value: summaryData.deliveredOrders || 0 },
        { label: 'Pending Orders', value: summaryData.pendingOrders || 0 },
        { label: 'Completion Rate', value: `${summaryData.completionRate || 0}%` },
        { label: 'Missing Payment Records', value: summaryData.missingPaymentRecords || 0 },
        { label: 'Missing Delivery Records', value: summaryData.missingDeliveryRecords || 0 },
    ];
    const orderColumns = [
        { header: 'Customer', key: 'customer' },
        { header: 'Date', value: (row) => row.date ? formatDate(row.date) : '-' },
        { header: 'Order Value', value: (row) => row.total || 0 },
        { header: 'Order Status', key: 'orderStatus' },
        { header: 'Payment', value: (row) => `${row.paymentMethod || '-'} / ${row.paymentStatus || '-'}` },
        { header: 'Delivery', key: 'deliveryStatus' },
        { header: 'Rider', value: (row) => row.riderName || '-' },
    ];

    return (
        <div className="space-y-6 animate-fade-in-up">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-surface-800">Order Operations</h1>
                    <p className="text-surface-500 text-sm">
                        Order status, payment status, delivery status, and sync checks for {data?.period?.label || 'selected period'}
                    </p>
                </div>
                <div className="flex flex-wrap gap-2">
                    <select value={period} onChange={(event) => setPeriod(event.target.value)} className="px-3 py-2 rounded-xl border border-surface-300 bg-white text-sm font-medium text-surface-700">
                        {periodOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                    </select>
                    <ReportExportActions
                        reportTitle="Order Operations Report"
                        reportSubtitle={`Order, payment, and delivery sync - ${data?.period?.label || ''}`}
                        summary={summary}
                        sections={[{ title: 'Recent Orders', columns: orderColumns, rows: recentOrders }]}
                        csvFilename="order-operations-report"
                        csvColumns={orderColumns}
                        csvRows={recentOrders}
                    />
                </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 xl:grid-cols-6 gap-4">
                <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-5">
                    <p className="text-surface-500 text-sm">Orders</p>
                    <p className="text-3xl font-bold text-primary-600">{summaryData.totalOrders || 0}</p>
                </div>
                <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-5">
                    <p className="text-surface-500 text-sm">Order Value</p>
                    <p className="text-2xl font-bold text-surface-800">{formatCurrency(summaryData.orderValue || summaryData.salesValue || 0)}</p>
                </div>
                <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-5">
                    <p className="text-surface-500 text-sm">Delivered</p>
                    <p className="text-3xl font-bold text-emerald-600">{summaryData.deliveredOrders || 0}</p>
                </div>
                <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-5">
                    <p className="text-surface-500 text-sm">Pending</p>
                    <p className="text-3xl font-bold text-amber-600">{summaryData.pendingOrders || 0}</p>
                </div>
                <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-5">
                    <p className="text-surface-500 text-sm">Completion Rate</p>
                    <p className="text-3xl font-bold text-surface-800">{summaryData.completionRate || 0}%</p>
                </div>
                <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-5">
                    <p className="text-surface-500 text-sm">Sync Issues</p>
                    <p className={`text-3xl font-bold ${(summaryData.missingPaymentRecords || summaryData.missingDeliveryRecords) ? 'text-red-600' : 'text-emerald-600'}`}>
                        {(summaryData.missingPaymentRecords || 0) + (summaryData.missingDeliveryRecords || 0)}
                    </p>
                </div>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                <div className="xl:col-span-2">
                    <ChartCard title="Monthly Orders" subtitle="Orders, delivered orders, and cancelled orders">
                        <ResponsiveContainer width="100%" height={310}>
                            <BarChart data={monthlyRows}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                                <XAxis dataKey="month" tick={{ fontSize: 11 }} stroke="#94a3b8" />
                                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} stroke="#94a3b8" />
                                <Tooltip contentStyle={{ borderRadius: 12, border: 'none' }} />
                                <Bar dataKey="orders" name="Orders" fill="#0f766e" radius={[6, 6, 0, 0]} />
                                <Bar dataKey="delivered" name="Delivered" fill="#10b981" radius={[6, 6, 0, 0]} />
                                <Bar dataKey="cancelled" name="Cancelled" fill="#ef4444" radius={[6, 6, 0, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </ChartCard>
                </div>

                <div className="bg-white rounded-xl shadow-sm border border-surface-200 overflow-hidden">
                    <div className="p-4 border-b border-surface-100">
                        <h2 className="text-base font-bold text-surface-800">Payment Status</h2>
                        <p className="text-xs text-surface-500 mt-1">Order totals grouped by payment status.</p>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <tbody className="divide-y divide-surface-100">
                                {paymentStatusRows.map((row) => (
                                    <tr key={row.status}>
                                        <td className="px-4 py-3 text-surface-700">{row.label}</td>
                                        <td className="px-4 py-3 text-surface-600">{row.count}</td>
                                        <td className="px-4 py-3 font-semibold text-surface-800">{formatCurrency(row.amount || 0)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-surface-200 overflow-hidden">
                <div className="p-4 border-b border-surface-100">
                    <h2 className="text-base font-bold text-surface-800">Recent Orders</h2>
                    <p className="text-xs text-surface-500 mt-1">Order, payment, delivery, and rider status in one row.</p>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead className="bg-surface-50 border-b border-surface-200">
                            <tr>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Customer</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Date</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Total</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Order</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Payment</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Delivery</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Rider</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-surface-100">
                            {recentOrders.map((row) => (
                                <tr key={row._id}>
                                    <td className="px-4 py-3 font-medium text-surface-800">{row.customer}</td>
                                    <td className="px-4 py-3 text-surface-600">{row.date ? formatDate(row.date) : '-'}</td>
                                    <td className="px-4 py-3 font-semibold text-surface-800">{formatCurrency(row.total || 0)}</td>
                                    <td className="px-4 py-3 text-surface-600 capitalize">{row.orderStatus}</td>
                                    <td className="px-4 py-3 text-surface-600 capitalize">{row.paymentMethod} / {row.paymentStatus}</td>
                                    <td className="px-4 py-3 text-surface-600 capitalize">{row.deliveryStatus}</td>
                                    <td className="px-4 py-3 text-surface-600">{row.riderName || '-'}</td>
                                </tr>
                            ))}
                            {recentOrders.length === 0 && (
                                <tr><td colSpan="7" className="px-4 py-6 text-center text-surface-500">No orders found.</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default OrderReports;

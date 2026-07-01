/**
 * DeliveryReports - Delivery status, late deliveries, and rider performance.
 */
import { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import ChartCard from '../../components/ui/ChartCard';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import ReportExportActions from '../../components/ui/ReportExportActions';
import reportService from '../../services/reportService';
import { formatDate } from '../../utils/helpers';

const periodOptions = [
    { value: 'this_month', label: 'This Month' },
    { value: 'last_month', label: 'Last Month' },
    { value: 'this_year', label: 'This Year' },
    { value: 'last_year', label: 'Last Year' },
];

const DeliveryReports = () => {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [period, setPeriod] = useState('this_month');

    useEffect(() => {
        let isMounted = true;
        const fetchReport = async () => {
            setLoading(true);
            try {
                const report = await reportService.getDeliveryReport({ period });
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
    const statusRows = data?.statusRows || [];
    const riderRows = data?.riderRows || [];
    const recentDeliveries = data?.recentDeliveries || [];
    const summary = [
        { label: 'Total Deliveries', value: summaryData.totalDeliveries || 0 },
        { label: 'Delivered', value: summaryData.deliveredDeliveries || 0 },
        { label: 'Active Deliveries', value: summaryData.activeDeliveries || 0 },
        { label: 'Failed Deliveries', value: summaryData.failedDeliveries || 0 },
        { label: 'Late Deliveries', value: summaryData.lateDeliveries || 0 },
        { label: 'Delivery Rate', value: `${summaryData.deliveryRate || 0}%` },
    ];
    const deliveryColumns = [
        { header: 'Customer', key: 'customer' },
        { header: 'Status', key: 'status' },
        { header: 'Rider', value: (row) => row.riderName || '-' },
        { header: 'Phone', value: (row) => row.riderPhone || '-' },
        { header: 'Vehicle', value: (row) => row.vehicleNumber || '-' },
        { header: 'ETA', value: (row) => row.estimatedDelivery ? formatDate(row.estimatedDelivery) : '-' },
        { header: 'Late', value: (row) => row.isLate ? 'Yes' : 'No' },
    ];

    return (
        <div className="space-y-6 animate-fade-in-up">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-surface-800">Delivery Performance</h1>
                    <p className="text-surface-500 text-sm">
                        Delivery status, late deliveries, and rider performance for {data?.period?.label || 'selected period'}
                    </p>
                </div>
                <div className="flex flex-wrap gap-2">
                    <select value={period} onChange={(event) => setPeriod(event.target.value)} className="px-3 py-2 rounded-xl border border-surface-300 bg-white text-sm font-medium text-surface-700">
                        {periodOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                    </select>
                    <ReportExportActions
                        reportTitle="Delivery Performance Report"
                        reportSubtitle={`Delivery status and rider performance - ${data?.period?.label || ''}`}
                        summary={summary}
                        sections={[
                            { title: 'Rider Performance', columns: [
                                { header: 'Rider', key: 'riderName' },
                                { header: 'Phone', key: 'riderPhone' },
                                { header: 'Vehicle', key: 'vehicleNumber' },
                                { header: 'Deliveries', key: 'deliveries' },
                                { header: 'Delivered', key: 'delivered' },
                                { header: 'Failed', key: 'failed' },
                                { header: 'Success Rate', value: (row) => `${row.successRate || 0}%` },
                            ], rows: riderRows },
                            { title: 'Recent Deliveries', columns: deliveryColumns, rows: recentDeliveries },
                        ]}
                        csvFilename="delivery-performance-report"
                        csvColumns={deliveryColumns}
                        csvRows={recentDeliveries}
                    />
                </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 xl:grid-cols-6 gap-4">
                <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-5">
                    <p className="text-surface-500 text-sm">Deliveries</p>
                    <p className="text-3xl font-bold text-primary-600">{summaryData.totalDeliveries || 0}</p>
                </div>
                <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-5">
                    <p className="text-surface-500 text-sm">Delivered</p>
                    <p className="text-3xl font-bold text-emerald-600">{summaryData.deliveredDeliveries || 0}</p>
                </div>
                <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-5">
                    <p className="text-surface-500 text-sm">Active</p>
                    <p className="text-3xl font-bold text-amber-600">{summaryData.activeDeliveries || 0}</p>
                </div>
                <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-5">
                    <p className="text-surface-500 text-sm">Failed</p>
                    <p className="text-3xl font-bold text-red-600">{summaryData.failedDeliveries || 0}</p>
                </div>
                <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-5">
                    <p className="text-surface-500 text-sm">Late</p>
                    <p className={`text-3xl font-bold ${(summaryData.lateDeliveries || 0) > 0 ? 'text-red-600' : 'text-emerald-600'}`}>
                        {summaryData.lateDeliveries || 0}
                    </p>
                </div>
                <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-5">
                    <p className="text-surface-500 text-sm">Delivery Rate</p>
                    <p className="text-3xl font-bold text-surface-800">{summaryData.deliveryRate || 0}%</p>
                </div>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                <div className="xl:col-span-2">
                    <ChartCard title="Monthly Deliveries" subtitle="Delivered, active, and failed deliveries">
                        <ResponsiveContainer width="100%" height={310}>
                            <BarChart data={monthlyRows}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                                <XAxis dataKey="month" tick={{ fontSize: 11 }} stroke="#94a3b8" />
                                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} stroke="#94a3b8" />
                                <Tooltip contentStyle={{ borderRadius: 12, border: 'none' }} />
                                <Bar dataKey="delivered" name="Delivered" fill="#10b981" radius={[6, 6, 0, 0]} />
                                <Bar dataKey="active" name="Active" fill="#f59e0b" radius={[6, 6, 0, 0]} />
                                <Bar dataKey="failed" name="Failed" fill="#ef4444" radius={[6, 6, 0, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </ChartCard>
                </div>

                <div className="bg-white rounded-xl shadow-sm border border-surface-200 overflow-hidden">
                    <div className="p-4 border-b border-surface-100">
                        <h2 className="text-base font-bold text-surface-800">Delivery Status</h2>
                    </div>
                    <table className="w-full text-sm">
                        <tbody className="divide-y divide-surface-100">
                            {statusRows.map((row) => (
                                <tr key={row.status}>
                                    <td className="px-4 py-3 text-surface-700">{row.label}</td>
                                    <td className="px-4 py-3 text-surface-600">{row.count}</td>
                                    <td className="px-4 py-3 text-surface-600">{row.share || 0}%</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-surface-200 overflow-hidden">
                <div className="p-4 border-b border-surface-100">
                    <h2 className="text-base font-bold text-surface-800">Rider Performance</h2>
                    <p className="text-xs text-surface-500 mt-1">Rider delivery count, failed deliveries, and success rate.</p>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead className="bg-surface-50 border-b border-surface-200">
                            <tr>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Rider</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Phone</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Vehicle</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Deliveries</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Delivered</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Failed</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Success</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-surface-100">
                            {riderRows.map((row) => (
                                <tr key={`${row.riderName}-${row.vehicleNumber}`}>
                                    <td className="px-4 py-3 font-medium text-surface-800">{row.riderName}</td>
                                    <td className="px-4 py-3 text-surface-600">{row.riderPhone || '-'}</td>
                                    <td className="px-4 py-3 text-surface-600">{row.vehicleNumber || '-'}</td>
                                    <td className="px-4 py-3 text-surface-600">{row.deliveries}</td>
                                    <td className="px-4 py-3 text-emerald-600 font-medium">{row.delivered}</td>
                                    <td className="px-4 py-3 text-red-600 font-medium">{row.failed}</td>
                                    <td className="px-4 py-3 font-semibold text-surface-800">{row.successRate || 0}%</td>
                                </tr>
                            ))}
                            {riderRows.length === 0 && (
                                <tr><td colSpan="7" className="px-4 py-6 text-center text-surface-500">No rider data found.</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-surface-200 overflow-hidden">
                <div className="p-4 border-b border-surface-100">
                    <h2 className="text-base font-bold text-surface-800">Recent Deliveries</h2>
                    <p className="text-xs text-surface-500 mt-1">Delivery status, rider details, ETA, and late flag.</p>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead className="bg-surface-50 border-b border-surface-200">
                            <tr>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Customer</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Status</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Rider</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Phone</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Vehicle</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">ETA</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Late</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-surface-100">
                            {recentDeliveries.map((row) => (
                                <tr key={row._id}>
                                    <td className="px-4 py-3 font-medium text-surface-800">{row.customer}</td>
                                    <td className="px-4 py-3 text-surface-600 capitalize">{row.status}</td>
                                    <td className="px-4 py-3 text-surface-600">{row.riderName || '-'}</td>
                                    <td className="px-4 py-3 text-surface-600">{row.riderPhone || '-'}</td>
                                    <td className="px-4 py-3 text-surface-600">{row.vehicleNumber || '-'}</td>
                                    <td className="px-4 py-3 text-surface-600">{row.estimatedDelivery ? formatDate(row.estimatedDelivery) : '-'}</td>
                                    <td className={`px-4 py-3 font-semibold ${row.isLate ? 'text-red-600' : 'text-emerald-600'}`}>{row.isLate ? 'Yes' : 'No'}</td>
                                </tr>
                            ))}
                            {recentDeliveries.length === 0 && (
                                <tr><td colSpan="7" className="px-4 py-6 text-center text-surface-500">No deliveries found.</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default DeliveryReports;

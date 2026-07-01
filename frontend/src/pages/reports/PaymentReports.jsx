/**
 * PaymentReports - Payment collection, COD due, and bank-transfer review summary.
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

const PaymentReports = () => {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [period, setPeriod] = useState('this_month');

    useEffect(() => {
        let isMounted = true;
        const fetchReport = async () => {
            setLoading(true);
            try {
                const report = await reportService.getPaymentReport({ period });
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
    const methodRows = data?.methodRows || [];
    const recentPayments = data?.recentPayments || [];
    const summary = [
        { label: 'Total Amount', value: formatCurrency(summaryData.totalAmount || 0) },
        { label: 'Completed Amount', value: formatCurrency(summaryData.completedAmount || 0) },
        { label: 'Pending Amount', value: formatCurrency(summaryData.pendingAmount || 0) },
        { label: 'Collection Rate', value: `${summaryData.collectionRate || 0}%` },
        { label: 'Bank Review Needed', value: summaryData.bankTransfersReviewNeeded || 0 },
        { label: 'Delivered COD Pending', value: formatCurrency(summaryData.deliveredCodPendingAmount || 0) },
    ];
    const paymentColumns = [
        { header: 'Customer', key: 'customer' },
        { header: 'Date', value: (row) => row.paymentDate ? formatDate(row.paymentDate) : '-' },
        { header: 'Amount', value: (row) => row.amount || 0 },
        { header: 'Method', key: 'method' },
        { header: 'Status', key: 'status' },
        { header: 'Receipt', value: (row) => row.hasReceipt ? 'Uploaded' : '-' },
        { header: 'Reference', key: 'transactionRef' },
    ];

    return (
        <div className="space-y-6 animate-fade-in-up">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-surface-800">Payment Review</h1>
                    <p className="text-surface-500 text-sm">
                        Payment collection, bank transfer review, and COD pending for {data?.period?.label || 'selected period'}
                    </p>
                </div>
                <div className="flex flex-wrap gap-2">
                    <select value={period} onChange={(event) => setPeriod(event.target.value)} className="px-3 py-2 rounded-xl border border-surface-300 bg-white text-sm font-medium text-surface-700">
                        {periodOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                    </select>
                    <ReportExportActions
                        reportTitle="Payment Review Report"
                        reportSubtitle={`Payment collection and review - ${data?.period?.label || ''}`}
                        summary={summary}
                        sections={[{ title: 'Recent Payments', columns: paymentColumns, rows: recentPayments }]}
                        csvFilename="payment-review-report"
                        csvColumns={paymentColumns}
                        csvRows={recentPayments}
                    />
                </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 xl:grid-cols-6 gap-4">
                <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-5">
                    <p className="text-surface-500 text-sm">Total Amount</p>
                    <p className="text-2xl font-bold text-surface-800">{formatCurrency(summaryData.totalAmount || 0)}</p>
                </div>
                <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-5">
                    <p className="text-surface-500 text-sm">Completed</p>
                    <p className="text-2xl font-bold text-emerald-600">{formatCurrency(summaryData.completedAmount || 0)}</p>
                </div>
                <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-5">
                    <p className="text-surface-500 text-sm">Pending</p>
                    <p className="text-2xl font-bold text-amber-600">{formatCurrency(summaryData.pendingAmount || 0)}</p>
                </div>
                <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-5">
                    <p className="text-surface-500 text-sm">Collection Rate</p>
                    <p className="text-3xl font-bold text-primary-600">{summaryData.collectionRate || 0}%</p>
                </div>
                <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-5">
                    <p className="text-surface-500 text-sm">Bank Review</p>
                    <p className={`text-3xl font-bold ${(summaryData.bankTransfersReviewNeeded || 0) > 0 ? 'text-red-600' : 'text-emerald-600'}`}>
                        {summaryData.bankTransfersReviewNeeded || 0}
                    </p>
                </div>
                <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-5">
                    <p className="text-surface-500 text-sm">COD Due</p>
                    <p className="text-2xl font-bold text-amber-600">{formatCurrency(summaryData.deliveredCodPendingAmount || 0)}</p>
                </div>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                <div className="xl:col-span-2">
                    <ChartCard title="Monthly Payments" subtitle="Completed and pending payment amounts">
                        <ResponsiveContainer width="100%" height={310}>
                            <BarChart data={monthlyRows}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                                <XAxis dataKey="month" tick={{ fontSize: 11 }} stroke="#94a3b8" />
                                <YAxis tick={{ fontSize: 11 }} stroke="#94a3b8" />
                                <Tooltip formatter={(value) => formatCurrency(value)} contentStyle={{ borderRadius: 12, border: 'none' }} />
                                <Bar dataKey="completedAmount" name="Completed" fill="#10b981" radius={[6, 6, 0, 0]} />
                                <Bar dataKey="pendingAmount" name="Pending" fill="#f59e0b" radius={[6, 6, 0, 0]} />
                                <Bar dataKey="failedAmount" name="Failed" fill="#ef4444" radius={[6, 6, 0, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </ChartCard>
                </div>

                <div className="space-y-6">
                    <div className="bg-white rounded-xl shadow-sm border border-surface-200 overflow-hidden">
                        <div className="p-4 border-b border-surface-100">
                            <h2 className="text-base font-bold text-surface-800">Payment Status</h2>
                        </div>
                        <table className="w-full text-sm">
                            <tbody className="divide-y divide-surface-100">
                                {statusRows.map((row) => (
                                    <tr key={row.status}>
                                        <td className="px-4 py-3 text-surface-700">{row.label}</td>
                                        <td className="px-4 py-3 text-surface-600">{row.count}</td>
                                        <td className="px-4 py-3 font-semibold text-surface-800">{formatCurrency(row.amount || 0)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    <div className="bg-white rounded-xl shadow-sm border border-surface-200 overflow-hidden">
                        <div className="p-4 border-b border-surface-100">
                            <h2 className="text-base font-bold text-surface-800">Payment Method</h2>
                        </div>
                        <table className="w-full text-sm">
                            <tbody className="divide-y divide-surface-100">
                                {methodRows.map((row) => (
                                    <tr key={row.method}>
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
                    <h2 className="text-base font-bold text-surface-800">Recent Payments</h2>
                    <p className="text-xs text-surface-500 mt-1">Receipt, reference, order status, and verification status.</p>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead className="bg-surface-50 border-b border-surface-200">
                            <tr>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Customer</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Date</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Amount</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Method</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Status</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Receipt</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Reference</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-surface-100">
                            {recentPayments.map((row) => (
                                <tr key={row._id}>
                                    <td className="px-4 py-3 font-medium text-surface-800">{row.customer}</td>
                                    <td className="px-4 py-3 text-surface-600">{row.paymentDate ? formatDate(row.paymentDate) : '-'}</td>
                                    <td className="px-4 py-3 font-semibold text-surface-800">{formatCurrency(row.amount || 0)}</td>
                                    <td className="px-4 py-3 text-surface-600 capitalize">{row.method}</td>
                                    <td className="px-4 py-3 text-surface-600 capitalize">{row.status}</td>
                                    <td className="px-4 py-3 text-surface-600">{row.hasReceipt ? 'Uploaded' : '-'}</td>
                                    <td className="px-4 py-3 text-surface-600">{row.transactionRef || '-'}</td>
                                </tr>
                            ))}
                            {recentPayments.length === 0 && (
                                <tr><td colSpan="7" className="px-4 py-6 text-center text-surface-500">No payments found.</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default PaymentReports;

/**
 * VendorReports - Vendor purchase, paid, and due summary.
 */
import { useEffect, useState } from 'react';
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

const VendorReports = () => {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [period, setPeriod] = useState('this_year');

    useEffect(() => {
        let isMounted = true;
        const fetchReport = async () => {
            setLoading(true);
            try {
                const report = await reportService.getVendorReport({ period });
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
    const vendorRows = data?.vendors || [];
    const topPayables = data?.topPayables || [];
    const summary = [
        { label: 'Total Vendors', value: summaryData.totalVendors || 0 },
        { label: 'Active Vendors', value: summaryData.activeVendors || 0 },
        { label: 'Total Purchased', value: formatCurrency(summaryData.totalPurchased || 0) },
        { label: 'Total Paid', value: formatCurrency(summaryData.totalPaid || 0) },
        { label: 'Total Due', value: formatCurrency(summaryData.totalDue || 0) },
    ];
    const columns = [
        { header: 'Vendor', key: 'name' },
        { header: 'Category', key: 'category' },
        { header: 'Transactions', key: 'transactionCount' },
        { header: 'Purchased', value: (row) => row.totalPurchased || 0 },
        { header: 'Paid', value: (row) => row.totalPaid || 0 },
        { header: 'Due', value: (row) => row.totalDue || 0 },
        { header: 'Last Activity', value: (row) => row.lastActivity ? formatDate(row.lastActivity) : '-' },
    ];

    return (
        <div className="space-y-6 animate-fade-in-up">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-surface-800">Vendor Payables</h1>
                    <p className="text-surface-500 text-sm">
                        Vendor purchases, paid amount, and due balance for {data?.period?.label || 'selected period'}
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
                        reportTitle="Vendor Payables Report"
                        reportSubtitle={`Vendor purchases, paid amount, and due balance - ${data?.period?.label || ''}`}
                        summary={summary}
                        sections={[{ title: 'Vendors', columns, rows: vendorRows }]}
                        csvFilename="vendor-payables-report"
                        csvColumns={columns}
                        csvRows={vendorRows}
                    />
                </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-5 gap-4">
                <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-5">
                    <p className="text-surface-500 text-sm">Vendors</p>
                    <p className="text-3xl font-bold text-primary-600">{summaryData.totalVendors || 0}</p>
                </div>
                <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-5">
                    <p className="text-surface-500 text-sm">Purchased</p>
                    <p className="text-2xl font-bold text-surface-800">{formatCurrency(summaryData.totalPurchased || 0)}</p>
                </div>
                <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-5">
                    <p className="text-surface-500 text-sm">Paid</p>
                    <p className="text-2xl font-bold text-emerald-600">{formatCurrency(summaryData.totalPaid || 0)}</p>
                </div>
                <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-5">
                    <p className="text-surface-500 text-sm">Due</p>
                    <p className={`text-2xl font-bold ${(summaryData.totalDue || 0) > 0 ? 'text-amber-600' : 'text-emerald-600'}`}>
                        {formatCurrency(summaryData.totalDue || 0)}
                    </p>
                </div>
                <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-5">
                    <p className="text-surface-500 text-sm">Inventory Purchases</p>
                    <p className="text-2xl font-bold text-accent-600">{formatCurrency(summaryData.inventoryPurchases || 0)}</p>
                </div>
            </div>

            {topPayables.length > 0 && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
                    <p className="text-sm font-bold text-amber-800">Vendors with due balance</p>
                    <div className="mt-3 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
                        {topPayables.map((vendor) => (
                            <div key={vendor._id} className="rounded-xl bg-white border border-amber-100 p-3">
                                <p className="text-sm font-bold text-surface-800 truncate">{vendor.name}</p>
                                <p className="text-xs text-surface-500 mt-1">{vendor.category}</p>
                                <p className="text-lg font-bold text-amber-600 mt-2">{formatCurrency(vendor.totalDue || 0)}</p>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            <div className="bg-white rounded-xl shadow-sm border border-surface-200 overflow-hidden">
                <div className="p-4 border-b border-surface-100">
                    <h2 className="text-base font-bold text-surface-800">Vendor Details</h2>
                    <p className="text-xs text-surface-500 mt-1">Manual expenses, inventory purchases, and animal purchases are combined here.</p>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead className="bg-surface-50 border-b border-surface-200">
                            <tr>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Vendor</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Category</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Purchased</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Paid</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Due</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Last Activity</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-surface-100">
                            {vendorRows.length === 0 ? (
                                <tr><td colSpan={6} className="px-4 py-8 text-center text-surface-400">No vendor records found</td></tr>
                            ) : vendorRows.map((vendor) => (
                                <tr key={vendor._id}>
                                    <td className="px-4 py-3">
                                        <p className="font-semibold text-surface-800">{vendor.name}</p>
                                        <p className="text-xs text-surface-400">{vendor.contactPerson || vendor.contact || '-'}</p>
                                    </td>
                                    <td className="px-4 py-3 text-surface-500 capitalize">{vendor.category}</td>
                                    <td className="px-4 py-3 text-surface-700 font-semibold">{formatCurrency(vendor.totalPurchased || 0)}</td>
                                    <td className="px-4 py-3 text-emerald-600 font-semibold">{formatCurrency(vendor.totalPaid || 0)}</td>
                                    <td className="px-4 py-3 text-amber-600 font-semibold">{formatCurrency(vendor.totalDue || 0)}</td>
                                    <td className="px-4 py-3 text-surface-500">{vendor.lastActivity ? formatDate(vendor.lastActivity) : '-'}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default VendorReports;

/**
 * InventoryReports - Inventory value, purchase cost, and movement summary.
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

const statusStyles = {
    in_stock: 'text-emerald-600 bg-emerald-50 border-emerald-100',
    low: 'text-amber-600 bg-amber-50 border-amber-100',
    out_of_stock: 'text-red-600 bg-red-50 border-red-100',
};

const InventoryReports = () => {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [period, setPeriod] = useState('this_year');

    useEffect(() => {
        let isMounted = true;
        const fetchReport = async () => {
            setLoading(true);
            try {
                const report = await reportService.getInventoryReport({ period });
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
    const categoryRows = data?.categoryRows || [];
    const movementRows = data?.movementRows || [];
    const monthlyRows = data?.monthlyData || [];
    const stockRows = data?.stockRows || [];
    const lowStockRows = data?.lowStockRows || [];
    const summary = [
        { label: 'Stock Value', value: formatCurrency(summaryData.stockValue || 0) },
        { label: 'Purchase Cost', value: formatCurrency(summaryData.purchaseCost || 0) },
        { label: 'Purchase Paid', value: formatCurrency(summaryData.purchasePaid || 0) },
        { label: 'Purchase Due', value: formatCurrency(summaryData.purchaseDue || 0) },
        { label: 'Low Stock Items', value: summaryData.lowStockItems || 0 },
    ];
    const stockColumns = [
        { header: 'Item', key: 'name' },
        { header: 'Category', key: 'category' },
        { header: 'Quantity', value: (row) => `${row.quantity || 0} ${row.unit || ''}` },
        { header: 'Stock Value', value: (row) => row.stockValue || 0 },
        { header: 'Vendor', key: 'vendorName' },
        { header: 'Status', key: 'status' },
    ];
    const movementColumns = [
        { header: 'Type', key: 'label' },
        { header: 'Records', key: 'count' },
        { header: 'Quantity', key: 'quantity' },
        { header: 'Cost', value: (row) => row.totalCost || 0 },
        { header: 'Paid', value: (row) => row.amountPaid || 0 },
        { header: 'Due', value: (row) => row.balanceDue || 0 },
    ];

    return (
        <div className="space-y-6 animate-fade-in-up">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-surface-800">Inventory Value</h1>
                    <p className="text-surface-500 text-sm">
                        Stock value, purchase cost, paid amount, and due balance for {data?.period?.label || 'selected period'}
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
                        reportTitle="Inventory Value Report"
                        reportSubtitle={`Stock value, movement cost, paid, and due - ${data?.period?.label || ''}`}
                        summary={summary}
                        sections={[
                            { title: 'Stock Items', columns: stockColumns, rows: stockRows },
                            { title: 'Inventory Movements', columns: movementColumns, rows: movementRows },
                        ]}
                        csvFilename="inventory-value-report"
                        csvColumns={stockColumns}
                        csvRows={stockRows}
                    />
                </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-5 gap-4">
                <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-5">
                    <p className="text-surface-500 text-sm">Stock Value</p>
                    <p className="text-2xl font-bold text-primary-600">{formatCurrency(summaryData.stockValue || 0)}</p>
                </div>
                <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-5">
                    <p className="text-surface-500 text-sm">Items</p>
                    <p className="text-3xl font-bold text-surface-800">{summaryData.totalItems || 0}</p>
                </div>
                <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-5">
                    <p className="text-surface-500 text-sm">Purchase Cost</p>
                    <p className="text-2xl font-bold text-surface-800">{formatCurrency(summaryData.purchaseCost || 0)}</p>
                </div>
                <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-5">
                    <p className="text-surface-500 text-sm">Purchase Due</p>
                    <p className={`text-2xl font-bold ${(summaryData.purchaseDue || 0) > 0 ? 'text-amber-600' : 'text-emerald-600'}`}>
                        {formatCurrency(summaryData.purchaseDue || 0)}
                    </p>
                </div>
                <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-5">
                    <p className="text-surface-500 text-sm">Low / Out</p>
                    <p className="text-3xl font-bold text-red-600">{summaryData.lowStockItems || 0} / {summaryData.outOfStockItems || 0}</p>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <ChartCard title="Inventory Purchase Flow" subtitle={data?.period?.label || 'Selected period'}>
                    <ResponsiveContainer width="100%" height={280}>
                        <BarChart data={monthlyRows}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                            <XAxis dataKey="month" tick={{ fontSize: 11 }} stroke="#94a3b8" />
                            <YAxis tick={{ fontSize: 11 }} stroke="#94a3b8" />
                            <Tooltip formatter={(value) => formatCurrency(value)} contentStyle={{ borderRadius: 12, border: 'none' }} />
                            <Bar dataKey="purchaseCost" fill="#10b981" name="Purchase Cost" radius={[6, 6, 0, 0]} />
                            <Bar dataKey="purchasePaid" fill="#3b82f6" name="Paid" radius={[6, 6, 0, 0]} />
                            <Bar dataKey="purchaseDue" fill="#f59e0b" name="Due" radius={[6, 6, 0, 0]} />
                        </BarChart>
                    </ResponsiveContainer>
                </ChartCard>

                <div className="bg-white rounded-xl shadow-sm border border-surface-200 overflow-hidden">
                    <div className="p-4 border-b border-surface-100">
                        <h2 className="text-base font-bold text-surface-800">Category Value</h2>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead className="bg-surface-50 border-b border-surface-200">
                                <tr>
                                    <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Category</th>
                                    <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Items</th>
                                    <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Value</th>
                                    <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Low</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-surface-100">
                                {categoryRows.length === 0 ? (
                                    <tr><td colSpan={4} className="px-4 py-8 text-center text-surface-400">No inventory category data found</td></tr>
                                ) : categoryRows.map((row) => (
                                    <tr key={row.category}>
                                        <td className="px-4 py-3 text-surface-700">{row.label}</td>
                                        <td className="px-4 py-3 text-surface-500">{row.items || 0}</td>
                                        <td className="px-4 py-3 text-primary-600 font-semibold">{formatCurrency(row.stockValue || 0)}</td>
                                        <td className="px-4 py-3 text-amber-600 font-semibold">{row.lowStockItems || 0}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {lowStockRows.length > 0 && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
                    <p className="text-sm font-bold text-amber-800">Low stock items needing attention</p>
                    <div className="mt-3 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
                        {lowStockRows.map((item) => (
                            <div key={item._id} className="rounded-xl bg-white border border-amber-100 p-3">
                                <p className="text-sm font-bold text-surface-800 truncate">{item.name}</p>
                                <p className="text-xs text-surface-500 mt-1">{item.quantity} {item.unit} available, minimum {item.minStock}</p>
                                <p className="text-xs text-surface-400 mt-1">Vendor: {item.vendorName}</p>
                                <p className="text-sm font-bold text-amber-600 mt-2">Reorder: {item.reorderQuantity || 0} {item.unit}</p>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            <div className="bg-white rounded-xl shadow-sm border border-surface-200 overflow-hidden">
                <div className="p-4 border-b border-surface-100">
                    <h2 className="text-base font-bold text-surface-800">Stock Items</h2>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead className="bg-surface-50 border-b border-surface-200">
                            <tr>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Item</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Quantity</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Value</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Vendor</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Expiry</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Status</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-surface-100">
                            {stockRows.length === 0 ? (
                                <tr><td colSpan={6} className="px-4 py-8 text-center text-surface-400">No stock items found</td></tr>
                            ) : stockRows.map((item) => (
                                <tr key={item._id}>
                                    <td className="px-4 py-3">
                                        <p className="font-semibold text-surface-800">{item.name}</p>
                                        <p className="text-xs text-surface-400 capitalize">{item.category}</p>
                                    </td>
                                    <td className="px-4 py-3 text-surface-700">{item.quantity || 0} {item.unit}</td>
                                    <td className="px-4 py-3 text-primary-600 font-semibold">{formatCurrency(item.stockValue || 0)}</td>
                                    <td className="px-4 py-3 text-surface-500">{item.vendorName}</td>
                                    <td className="px-4 py-3 text-surface-500">{item.expiryDate ? formatDate(item.expiryDate) : '-'}</td>
                                    <td className="px-4 py-3">
                                        <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-semibold border ${statusStyles[item.status] || statusStyles.in_stock}`}>
                                            {String(item.status || 'in_stock').replace(/_/g, ' ')}
                                        </span>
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

export default InventoryReports;

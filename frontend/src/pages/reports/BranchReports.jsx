/**
 * BranchReports - Branch-wise operational and financial performance
 */
import { useEffect, useState } from 'react';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import ReportExportActions from '../../components/ui/ReportExportActions';
import StatusBadge from '../../components/ui/StatusBadge';
import reportService from '../../services/reportService';
import { formatCurrency } from '../../utils/helpers';

const BranchReports = () => {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetch = async () => {
            try {
                setData(await reportService.getBranchReport());
            } catch (error) {
                console.error(error);
            } finally {
                setLoading(false);
            }
        };
        fetch();
    }, []);

    if (loading) return <LoadingSpinner fullPage />;

    const summaryData = data?.summary || {};
    const branches = data?.branches || [];
    const summary = [
        { label: 'Total Branches', value: summaryData.totalBranches || 0 },
        { label: 'Active Branches', value: summaryData.activeBranches || 0 },
        { label: 'Sales Value', value: formatCurrency(summaryData.totalRevenue || 0) },
        { label: 'Received Cash', value: formatCurrency(summaryData.salesReceived || 0) },
        { label: 'Sales Due', value: formatCurrency(summaryData.salesDue || 0) },
        { label: 'Net Profit / Loss', value: formatCurrency(Math.abs(summaryData.netProfit || 0)) },
        { label: 'Inventory Value', value: formatCurrency(summaryData.inventoryValue || 0) },
        { label: 'Active Animals', value: `${summaryData.activeAnimals || 0} / ${summaryData.totalAnimals || 0}` },
    ];
    const columns = [
        { header: 'Branch', key: 'name' },
        { header: 'Location', value: (row) => row.location || '-' },
        { header: 'Manager', value: (row) => row.manager?.name || '-' },
        { header: 'Status', value: (row) => (row.isActive ? 'Active' : 'Inactive') },
        { header: 'Sales Value', value: (row) => row.totalRevenue || 0 },
        { header: 'Received', value: (row) => row.salesReceived || 0 },
        { header: 'Expenses', value: (row) => row.totalExpenses || 0 },
        { header: 'Net Profit / Loss', value: (row) => row.netProfit || 0 },
        { header: 'Sales Due', value: (row) => row.salesDue || 0 },
        { header: 'Expense Due', value: (row) => row.expenseDue || 0 },
        { header: 'Animals', value: (row) => row.totalAnimals || 0 },
        { header: 'Inventory Value', value: (row) => row.inventoryValue || 0 },
        { header: 'Pending Orders', value: (row) => row.pendingOrders || 0 },
        { header: 'Low Stock', value: (row) => row.lowStockItems || 0 },
    ];

    return (
        <div className="space-y-6 animate-fade-in-up">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-surface-800">Branch Performance</h1>
                    <p className="text-surface-500 text-sm">Branch-wise operations, sales, inventory, and expense health</p>
                </div>
                <ReportExportActions
                    reportTitle="Branch Performance Report"
                    reportSubtitle="Branch-wise operational and financial summary"
                    summary={summary}
                    sections={[{ title: 'Branch Performance', columns, rows: branches }]}
                    csvFilename="branch-performance-report"
                    csvColumns={columns}
                    csvRows={branches}
                />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-6 gap-4">
                <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-5">
                    <p className="text-surface-500 text-sm">Total Branches</p>
                    <p className="text-3xl font-bold text-primary-600">{summaryData.totalBranches || 0}</p>
                </div>
                <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-5">
                    <p className="text-surface-500 text-sm">Sales Value</p>
                    <p className="text-2xl font-bold text-emerald-600">{formatCurrency(summaryData.totalRevenue || 0)}</p>
                </div>
                <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-5">
                    <p className="text-surface-500 text-sm">Received Cash</p>
                    <p className="text-2xl font-bold text-primary-600">{formatCurrency(summaryData.salesReceived || 0)}</p>
                </div>
                <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-5">
                    <p className="text-surface-500 text-sm">Sales Due</p>
                    <p className={`text-2xl font-bold ${(summaryData.salesDue || 0) > 0 ? 'text-amber-600' : 'text-emerald-600'}`}>{formatCurrency(summaryData.salesDue || 0)}</p>
                </div>
                <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-5">
                    <p className="text-surface-500 text-sm">Expenses</p>
                    <p className="text-2xl font-bold text-red-600">{formatCurrency(summaryData.totalExpenses || 0)}</p>
                </div>
                <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-5">
                    <p className="text-surface-500 text-sm">Net Profit / Loss</p>
                    <p className={`text-2xl font-bold ${(summaryData.netProfit || 0) >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                        {formatCurrency(Math.abs(summaryData.netProfit || 0))}
                    </p>
                </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-surface-200 overflow-hidden">
                <div className="p-4 border-b border-surface-100">
                    <h2 className="text-base font-bold text-surface-800">Branch Data</h2>
                    <p className="text-xs text-surface-500 mt-1">Synced from animals, inventory, orders, sales, expenses, salaries, employees, deliveries, products, and milk records</p>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead className="bg-surface-50 border-b border-surface-200">
                            <tr>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Branch</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Manager</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Status</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Sales Value</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Received</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Expenses</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Profit / Loss</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Due</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Animals</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Inventory</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Orders</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Milk</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-surface-100">
                            {branches.length === 0 ? (
                                <tr>
                                    <td colSpan={12} className="px-4 py-8 text-center text-surface-400">No branch report data found</td>
                                </tr>
                            ) : branches.map((branch) => {
                                const branchProfit = branch.netProfit || 0;
                                const totalDue = (branch.salesDue || 0) + (branch.expenseDue || 0);

                                return (
                                    <tr key={branch._id}>
                                        <td className="px-4 py-3">
                                            <p className="font-semibold text-surface-800">{branch.name}</p>
                                            <p className="text-xs text-surface-400">{branch.location || '-'}</p>
                                        </td>
                                        <td className="px-4 py-3 text-surface-600">{branch.manager?.name || '-'}</td>
                                        <td className="px-4 py-3">
                                            <StatusBadge status={branch.isActive ? 'active' : 'inactive'} />
                                        </td>
                                        <td className="px-4 py-3 text-emerald-600 font-semibold">{formatCurrency(branch.totalRevenue || 0)}</td>
                                        <td className="px-4 py-3 text-primary-600 font-semibold">{formatCurrency(branch.salesReceived || 0)}</td>
                                        <td className="px-4 py-3 text-red-600 font-semibold">{formatCurrency(branch.totalExpenses || 0)}</td>
                                        <td className={`px-4 py-3 font-semibold ${branchProfit >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                                            {formatCurrency(Math.abs(branchProfit))}
                                        </td>
                                        <td className={`px-4 py-3 font-semibold ${totalDue > 0 ? 'text-red-600' : 'text-surface-500'}`}>
                                            {formatCurrency(totalDue)}
                                        </td>
                                        <td className="px-4 py-3 text-surface-600">
                                            {branch.activeAnimals || 0} active / {branch.totalAnimals || 0} total
                                        </td>
                                        <td className="px-4 py-3 text-surface-600">
                                            <p>{formatCurrency(branch.inventoryValue || 0)}</p>
                                            <p className="text-xs text-surface-400">{branch.lowStockItems || 0} low stock</p>
                                        </td>
                                        <td className="px-4 py-3 text-surface-600">
                                            <p>{branch.totalOrders || 0} total</p>
                                            <p className="text-xs text-surface-400">{branch.pendingOrders || 0} pending</p>
                                        </td>
                                        <td className="px-4 py-3 text-primary-700 font-semibold">{branch.last10DaysMilk || 0} L</td>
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

export default BranchReports;

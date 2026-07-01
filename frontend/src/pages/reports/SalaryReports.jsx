/**
 * SalaryReports - Payroll, due salary, and advance salary summary.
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
import { formatCurrency, formatDate } from '../../utils/helpers';

const periodOptions = [
    { value: 'this_month', label: 'This Month' },
    { value: 'last_month', label: 'Last Month' },
    { value: 'next_month', label: 'Next Month Forecast' },
    { value: 'this_year', label: 'This Year' },
    { value: 'last_year', label: 'Last Year' },
    { value: 'next_year', label: 'Next Year Forecast' },
];

const SalaryReports = () => {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [period, setPeriod] = useState('this_year');

    useEffect(() => {
        let isMounted = true;
        const fetchReport = async () => {
            setLoading(true);
            try {
                const report = await reportService.getSalaryReport({ period });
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

    const monthlyRows = data?.monthlyData || [];
    const statusRows = data?.statusRows || [];
    const employeeRows = data?.employeeRows || [];
    const openAdvanceRows = data?.openAdvanceRows || [];
    const summary = [
        { label: 'Gross Salary', value: formatCurrency(data?.totalGross || 0) },
        { label: 'Advance Deducted', value: formatCurrency(data?.totalAdvanceDeduction || 0) },
        { label: 'Net Payable', value: formatCurrency(data?.totalNetPayable || 0) },
        { label: 'Paid', value: formatCurrency(data?.totalPaid || 0) },
        { label: 'Due', value: formatCurrency(data?.totalDue || 0) },
        { label: 'Open Advances', value: formatCurrency(data?.openAdvanceTotal || 0) },
    ];
    const employeeColumns = [
        { header: 'Employee', key: 'employeeName' },
        { header: 'Department', key: 'department' },
        { header: 'Records', key: 'records' },
        { header: 'Gross', value: (row) => row.grossAmount || 0 },
        { header: 'Advance Deducted', value: (row) => row.advanceDeduction || 0 },
        { header: 'Paid', value: (row) => row.amountPaid || 0 },
        { header: 'Due', value: (row) => row.balanceDue || 0 },
    ];
    const advanceColumns = [
        { header: 'Employee', key: 'employeeName' },
        { header: 'Date', value: (row) => row.date ? formatDate(row.date) : '-' },
        { header: 'Advance', value: (row) => row.amount || 0 },
        { header: 'Applied', value: (row) => row.appliedAmount || 0 },
        { header: 'Remaining', value: (row) => row.remainingAmount || 0 },
        { header: 'Status', key: 'status' },
    ];

    return (
        <div className="space-y-6 animate-fade-in-up">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-surface-800">Salary Reports</h1>
                    <p className="text-surface-500 text-sm">
                        Payroll, paid amount, due salary, and advance salary for {data?.period?.label || 'selected period'}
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
                        reportTitle="Salary Report"
                        reportSubtitle={`Payroll, paid, due, and advance salary - ${data?.period?.label || ''}`}
                        summary={summary}
                        sections={[
                            { title: 'Employee Salary', columns: employeeColumns, rows: employeeRows },
                            { title: 'Open Salary Advances', columns: advanceColumns, rows: openAdvanceRows },
                        ]}
                        csvFilename="salary-report"
                        csvColumns={employeeColumns}
                        csvRows={employeeRows}
                    />
                </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 xl:grid-cols-6 gap-4">
                <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-5">
                    <p className="text-surface-500 text-sm">Gross Salary</p>
                    <p className="text-2xl font-bold text-surface-800">{formatCurrency(data?.totalGross || 0)}</p>
                </div>
                <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-5">
                    <p className="text-surface-500 text-sm">Advance Deducted</p>
                    <p className="text-2xl font-bold text-accent-600">{formatCurrency(data?.totalAdvanceDeduction || 0)}</p>
                </div>
                <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-5">
                    <p className="text-surface-500 text-sm">Net Payable</p>
                    <p className="text-2xl font-bold text-primary-600">{formatCurrency(data?.totalNetPayable || 0)}</p>
                </div>
                <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-5">
                    <p className="text-surface-500 text-sm">Paid</p>
                    <p className="text-2xl font-bold text-emerald-600">{formatCurrency(data?.totalPaid || 0)}</p>
                </div>
                <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-5">
                    <p className="text-surface-500 text-sm">Due</p>
                    <p className={`text-2xl font-bold ${(data?.totalDue || 0) > 0 ? 'text-amber-600' : 'text-emerald-600'}`}>
                        {formatCurrency(data?.totalDue || 0)}
                    </p>
                </div>
                <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-5">
                    <p className="text-surface-500 text-sm">Open Advances</p>
                    <p className="text-2xl font-bold text-red-600">{formatCurrency(data?.openAdvanceTotal || 0)}</p>
                </div>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                <div className="xl:col-span-2">
                    <ChartCard
                        title="Monthly Payroll"
                        subtitle="Net payable, paid amount, and due salary by month"
                    >
                        <ResponsiveContainer width="100%" height={320}>
                            <BarChart data={monthlyRows}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                                <XAxis dataKey="month" tick={{ fontSize: 11 }} stroke="#94a3b8" />
                                <YAxis tick={{ fontSize: 11 }} stroke="#94a3b8" />
                                <Tooltip formatter={(value) => formatCurrency(value)} contentStyle={{ borderRadius: 12, border: 'none' }} />
                                <Bar dataKey="netPayable" name="Net Payable" fill="#0f766e" radius={[6, 6, 0, 0]} />
                                <Bar dataKey="amountPaid" name="Paid" fill="#10b981" radius={[6, 6, 0, 0]} />
                                <Bar dataKey="balanceDue" name="Due" fill="#f59e0b" radius={[6, 6, 0, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </ChartCard>
                </div>

                <div className="bg-white rounded-xl shadow-sm border border-surface-200 overflow-hidden">
                    <div className="p-4 border-b border-surface-100">
                        <h2 className="text-base font-bold text-surface-800">Payment Status</h2>
                        <p className="text-xs text-surface-500 mt-1">Salary records grouped by payment status.</p>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead className="bg-surface-50 border-b border-surface-200">
                                <tr>
                                    <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Status</th>
                                    <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Records</th>
                                    <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Due</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-surface-100">
                                {statusRows.map((row) => (
                                    <tr key={row.status}>
                                        <td className="px-4 py-3 text-surface-700">{row.label}</td>
                                        <td className="px-4 py-3 text-surface-600">{row.count}</td>
                                        <td className={`px-4 py-3 font-semibold ${(row.due || 0) > 0 ? 'text-amber-600' : 'text-emerald-600'}`}>
                                            {formatCurrency(row.due || 0)}
                                        </td>
                                    </tr>
                                ))}
                                {statusRows.length === 0 && (
                                    <tr><td colSpan="3" className="px-4 py-6 text-center text-surface-500">No salary records found.</td></tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-surface-200 overflow-hidden">
                <div className="p-4 border-b border-surface-100">
                    <h2 className="text-base font-bold text-surface-800">Employee Salary Details</h2>
                    <p className="text-xs text-surface-500 mt-1">Gross salary, advance deduction, paid amount, and due amount by employee.</p>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead className="bg-surface-50 border-b border-surface-200">
                            <tr>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Employee</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Department</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Gross</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Advance Deducted</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Paid</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Due</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-surface-100">
                            {employeeRows.map((row) => (
                                <tr key={`${row.employee || row.employeeName}-${row.records}`}>
                                    <td className="px-4 py-3 font-medium text-surface-800">{row.employeeName}</td>
                                    <td className="px-4 py-3 text-surface-600">{row.department || '-'}</td>
                                    <td className="px-4 py-3 text-surface-700">{formatCurrency(row.grossAmount || 0)}</td>
                                    <td className="px-4 py-3 text-accent-600 font-medium">{formatCurrency(row.advanceDeduction || 0)}</td>
                                    <td className="px-4 py-3 text-emerald-600 font-medium">{formatCurrency(row.amountPaid || 0)}</td>
                                    <td className={`px-4 py-3 font-semibold ${(row.balanceDue || 0) > 0 ? 'text-amber-600' : 'text-emerald-600'}`}>
                                        {formatCurrency(row.balanceDue || 0)}
                                    </td>
                                </tr>
                            ))}
                            {employeeRows.length === 0 && (
                                <tr><td colSpan="6" className="px-4 py-6 text-center text-surface-500">No employee salary rows found.</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-surface-200 overflow-hidden">
                <div className="p-4 border-b border-surface-100">
                    <h2 className="text-base font-bold text-surface-800">Open Salary Advances</h2>
                    <p className="text-xs text-surface-500 mt-1">Advance salary that still needs to be adjusted in future payroll.</p>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead className="bg-surface-50 border-b border-surface-200">
                            <tr>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Employee</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Date</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Advance</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Applied</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Remaining</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Status</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-surface-100">
                            {openAdvanceRows.map((row) => (
                                <tr key={row._id}>
                                    <td className="px-4 py-3 font-medium text-surface-800">{row.employeeName}</td>
                                    <td className="px-4 py-3 text-surface-600">{row.date ? formatDate(row.date) : '-'}</td>
                                    <td className="px-4 py-3 text-surface-700">{formatCurrency(row.amount || 0)}</td>
                                    <td className="px-4 py-3 text-emerald-600 font-medium">{formatCurrency(row.appliedAmount || 0)}</td>
                                    <td className="px-4 py-3 text-amber-600 font-semibold">{formatCurrency(row.remainingAmount || 0)}</td>
                                    <td className="px-4 py-3 text-surface-600 capitalize">{row.status}</td>
                                </tr>
                            ))}
                            {openAdvanceRows.length === 0 && (
                                <tr><td colSpan="6" className="px-4 py-6 text-center text-surface-500">No open salary advances.</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default SalaryReports;

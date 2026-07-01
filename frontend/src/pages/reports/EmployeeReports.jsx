/**
 * EmployeeReports - Workforce, department, position, and payroll forecast summary.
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

const EmployeeReports = () => {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [period, setPeriod] = useState('this_year');

    useEffect(() => {
        let isMounted = true;
        const fetchReport = async () => {
            setLoading(true);
            try {
                const report = await reportService.getEmployeeReport({ period });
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
    const departmentRows = data?.departmentRows || [];
    const positionRows = data?.positionRows || [];
    const recentEmployees = data?.recentEmployees || [];
    const statusRows = data?.statusRows || [];
    const summary = [
        { label: 'Total Employees', value: summaryData.totalEmployees || 0 },
        { label: 'Active Employees', value: summaryData.activeEmployees || 0 },
        { label: 'Inactive Employees', value: summaryData.inactiveEmployees || 0 },
        { label: 'Monthly Payroll', value: formatCurrency(summaryData.monthlyPayroll || 0) },
        { label: 'Period Payroll Forecast', value: formatCurrency(summaryData.payrollForPeriod || 0) },
        { label: 'Joined In Period', value: summaryData.joinedThisPeriod || 0 },
    ];
    const departmentColumns = [
        { header: 'Department', key: 'label' },
        { header: 'Employees', key: 'count' },
        { header: 'Monthly Payroll', value: (row) => row.monthlyPayroll || 0 },
    ];
    const positionColumns = [
        { header: 'Position', key: 'label' },
        { header: 'Employees', key: 'count' },
        { header: 'Monthly Payroll', value: (row) => row.monthlyPayroll || 0 },
    ];
    const employeeColumns = [
        { header: 'Employee', key: 'name' },
        { header: 'Department', key: 'department' },
        { header: 'Position', key: 'position' },
        { header: 'Salary', value: (row) => row.salary || 0 },
        { header: 'Joining Date', value: (row) => row.joiningDate ? formatDate(row.joiningDate) : '-' },
        { header: 'Status', key: 'status' },
    ];

    return (
        <div className="space-y-6 animate-fade-in-up">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-surface-800">Employee Reports</h1>
                    <p className="text-surface-500 text-sm">
                        Workforce status, payroll forecast, departments, and positions for {data?.period?.label || 'selected period'}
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
                        reportTitle="Employee Report"
                        reportSubtitle={`Workforce and payroll forecast - ${data?.period?.label || ''}`}
                        summary={summary}
                        sections={[
                            { title: 'Departments', columns: departmentColumns, rows: departmentRows },
                            { title: 'Positions', columns: positionColumns, rows: positionRows },
                            { title: 'Recent Employees', columns: employeeColumns, rows: recentEmployees },
                        ]}
                        csvFilename="employee-report"
                        csvColumns={employeeColumns}
                        csvRows={recentEmployees}
                    />
                </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 xl:grid-cols-6 gap-4">
                <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-5">
                    <p className="text-surface-500 text-sm">Total Employees</p>
                    <p className="text-3xl font-bold text-primary-600">{summaryData.totalEmployees || 0}</p>
                </div>
                <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-5">
                    <p className="text-surface-500 text-sm">Active</p>
                    <p className="text-3xl font-bold text-emerald-600">{summaryData.activeEmployees || 0}</p>
                </div>
                <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-5">
                    <p className="text-surface-500 text-sm">Inactive</p>
                    <p className="text-3xl font-bold text-amber-600">{summaryData.inactiveEmployees || 0}</p>
                </div>
                <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-5">
                    <p className="text-surface-500 text-sm">Terminated</p>
                    <p className="text-3xl font-bold text-red-600">{summaryData.terminatedEmployees || 0}</p>
                </div>
                <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-5">
                    <p className="text-surface-500 text-sm">Monthly Payroll</p>
                    <p className="text-2xl font-bold text-surface-800">{formatCurrency(summaryData.monthlyPayroll || 0)}</p>
                </div>
                <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-5">
                    <p className="text-surface-500 text-sm">Period Forecast</p>
                    <p className="text-2xl font-bold text-accent-600">{formatCurrency(summaryData.payrollForPeriod || 0)}</p>
                </div>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                <ChartCard title="Department Payroll" subtitle="Employee count and monthly payroll by department">
                    <ResponsiveContainer width="100%" height={310}>
                        <BarChart data={departmentRows}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                            <XAxis dataKey="label" tick={{ fontSize: 11 }} stroke="#94a3b8" />
                            <YAxis tick={{ fontSize: 11 }} stroke="#94a3b8" />
                            <Tooltip formatter={(value, name) => (name === 'monthlyPayroll' ? formatCurrency(value) : value)} contentStyle={{ borderRadius: 12, border: 'none' }} />
                            <Bar dataKey="count" name="Employees" fill="#10b981" radius={[6, 6, 0, 0]} />
                            <Bar dataKey="monthlyPayroll" name="Monthly Payroll" fill="#0f766e" radius={[6, 6, 0, 0]} />
                        </BarChart>
                    </ResponsiveContainer>
                </ChartCard>

                <div className="bg-white rounded-xl shadow-sm border border-surface-200 overflow-hidden">
                    <div className="p-4 border-b border-surface-100">
                        <h2 className="text-base font-bold text-surface-800">Employee Status</h2>
                        <p className="text-xs text-surface-500 mt-1">Active, inactive, and terminated employee records.</p>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead className="bg-surface-50 border-b border-surface-200">
                                <tr>
                                    <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Status</th>
                                    <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Employees</th>
                                    <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Monthly Payroll</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-surface-100">
                                {statusRows.map((row) => (
                                    <tr key={row.status}>
                                        <td className="px-4 py-3 text-surface-700">{row.label}</td>
                                        <td className="px-4 py-3 text-surface-600">{row.count}</td>
                                        <td className="px-4 py-3 font-semibold text-surface-800">{formatCurrency(row.monthlyPayroll || 0)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                <div className="bg-white rounded-xl shadow-sm border border-surface-200 overflow-hidden">
                    <div className="p-4 border-b border-surface-100">
                        <h2 className="text-base font-bold text-surface-800">Departments</h2>
                        <p className="text-xs text-surface-500 mt-1">Employee count and monthly payroll by department.</p>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead className="bg-surface-50 border-b border-surface-200">
                                <tr>
                                    <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Department</th>
                                    <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Employees</th>
                                    <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Monthly Payroll</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-surface-100">
                                {departmentRows.map((row) => (
                                    <tr key={row.department}>
                                        <td className="px-4 py-3 font-medium text-surface-800">{row.label}</td>
                                        <td className="px-4 py-3 text-surface-600">{row.count}</td>
                                        <td className="px-4 py-3 font-semibold text-surface-800">{formatCurrency(row.monthlyPayroll || 0)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>

                <div className="bg-white rounded-xl shadow-sm border border-surface-200 overflow-hidden">
                    <div className="p-4 border-b border-surface-100">
                        <h2 className="text-base font-bold text-surface-800">Positions</h2>
                        <p className="text-xs text-surface-500 mt-1">Employee count and monthly payroll by job role.</p>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead className="bg-surface-50 border-b border-surface-200">
                                <tr>
                                    <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Position</th>
                                    <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Employees</th>
                                    <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Monthly Payroll</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-surface-100">
                                {positionRows.map((row) => (
                                    <tr key={row.position}>
                                        <td className="px-4 py-3 font-medium text-surface-800">{row.label}</td>
                                        <td className="px-4 py-3 text-surface-600">{row.count}</td>
                                        <td className="px-4 py-3 font-semibold text-surface-800">{formatCurrency(row.monthlyPayroll || 0)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-surface-200 overflow-hidden">
                <div className="p-4 border-b border-surface-100">
                    <h2 className="text-base font-bold text-surface-800">Recent Employees</h2>
                    <p className="text-xs text-surface-500 mt-1">Latest employee records with salary and status.</p>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead className="bg-surface-50 border-b border-surface-200">
                            <tr>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Employee</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Department</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Position</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Salary</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Joining Date</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Status</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-surface-100">
                            {recentEmployees.map((row) => (
                                <tr key={row._id}>
                                    <td className="px-4 py-3 font-medium text-surface-800">{row.name}</td>
                                    <td className="px-4 py-3 text-surface-600">{row.department || '-'}</td>
                                    <td className="px-4 py-3 text-surface-600">{row.position || '-'}</td>
                                    <td className="px-4 py-3 font-semibold text-surface-800">{formatCurrency(row.salary || 0)}</td>
                                    <td className="px-4 py-3 text-surface-600">{row.joiningDate ? formatDate(row.joiningDate) : '-'}</td>
                                    <td className="px-4 py-3 text-surface-600 capitalize">{row.status}</td>
                                </tr>
                            ))}
                            {recentEmployees.length === 0 && (
                                <tr><td colSpan="6" className="px-4 py-6 text-center text-surface-500">No employee records found.</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default EmployeeReports;

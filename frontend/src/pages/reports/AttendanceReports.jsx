/**
 * AttendanceReports - Employee attendance status and attendance-rate summary.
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

const periodOptions = [
    { value: 'this_month', label: 'This Month' },
    { value: 'last_month', label: 'Last Month' },
    { value: 'this_year', label: 'This Year' },
    { value: 'last_year', label: 'Last Year' },
];

const AttendanceReports = () => {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [period, setPeriod] = useState('this_month');

    useEffect(() => {
        let isMounted = true;
        const fetchReport = async () => {
            setLoading(true);
            try {
                const report = await reportService.getAttendanceReport({ period });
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

    const totalRecords = data?.totalRecords || 0;
    const rows = data?.byStatus || [
        { label: 'Present', status: 'present', count: data?.present || 0, share: 0 },
        { label: 'Absent', status: 'absent', count: data?.absent || 0, share: 0 },
        { label: 'Leave', status: 'leave', count: data?.leave || 0, share: 0 },
    ];
    const employeeRows = data?.employeeRows || [];
    const summary = [
        { label: 'Total Records', value: totalRecords },
        { label: 'Present', value: data?.present || 0 },
        { label: 'Absent', value: data?.absent || 0 },
        { label: 'Leave', value: data?.leave || 0 },
        { label: 'Attendance Rate', value: `${data?.averageAttendanceRate || 0}%` },
    ];
    const statusColumns = [
        { header: 'Status', key: 'label' },
        { header: 'Records', key: 'count' },
        { header: 'Share', value: (row) => `${row.share || 0}%` },
    ];
    const employeeColumns = [
        { header: 'Employee', key: 'employeeName' },
        { header: 'Department', key: 'department' },
        { header: 'Present', key: 'present' },
        { header: 'Absent', key: 'absent' },
        { header: 'Leave', key: 'leave' },
        { header: 'Attendance Rate', value: (row) => `${row.attendanceRate || 0}%` },
    ];

    return (
        <div className="space-y-6 animate-fade-in-up">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-surface-800">Attendance Reports</h1>
                    <p className="text-surface-500 text-sm">
                        Present, absent, leave, and employee attendance rate for {data?.period?.label || 'selected period'}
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
                        reportTitle="Attendance Report"
                        reportSubtitle={`Attendance status and employee attendance rate - ${data?.period?.label || ''}`}
                        summary={summary}
                        sections={[
                            { title: 'Attendance Status', columns: statusColumns, rows },
                            { title: 'Employee Attendance', columns: employeeColumns, rows: employeeRows },
                        ]}
                        csvFilename="attendance-report"
                        csvColumns={employeeColumns}
                        csvRows={employeeRows}
                    />
                </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-5 gap-4">
                <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-5">
                    <p className="text-surface-500 text-sm">Total Records</p>
                    <p className="text-3xl font-bold text-primary-600">{totalRecords}</p>
                </div>
                <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-5">
                    <p className="text-surface-500 text-sm">Present</p>
                    <p className="text-3xl font-bold text-emerald-600">{data?.present || 0}</p>
                </div>
                <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-5">
                    <p className="text-surface-500 text-sm">Absent</p>
                    <p className="text-3xl font-bold text-red-600">{data?.absent || 0}</p>
                </div>
                <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-5">
                    <p className="text-surface-500 text-sm">Leave</p>
                    <p className="text-3xl font-bold text-amber-600">{data?.leave || 0}</p>
                </div>
                <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-5">
                    <p className="text-surface-500 text-sm">Attendance Rate</p>
                    <p className="text-3xl font-bold text-surface-800">{data?.averageAttendanceRate || 0}%</p>
                </div>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                <div className="xl:col-span-2">
                    <ChartCard title="Attendance Status" subtitle="Present, absent, and leave record counts">
                        <ResponsiveContainer width="100%" height={300}>
                            <BarChart data={rows}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                                <XAxis dataKey="label" tick={{ fontSize: 11 }} stroke="#94a3b8" />
                                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} stroke="#94a3b8" />
                                <Tooltip contentStyle={{ borderRadius: 12, border: 'none' }} />
                                <Bar dataKey="count" fill="#10b981" radius={[6, 6, 0, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </ChartCard>
                </div>

                <div className="bg-white rounded-xl shadow-sm border border-surface-200 overflow-hidden">
                    <div className="p-4 border-b border-surface-100">
                        <h2 className="text-base font-bold text-surface-800">Status Share</h2>
                        <p className="text-xs text-surface-500 mt-1">Attendance record share by status.</p>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead className="bg-surface-50 border-b border-surface-200">
                                <tr>
                                    <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Status</th>
                                    <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Records</th>
                                    <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Share</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-surface-100">
                                {rows.map((row) => (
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
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-surface-200 overflow-hidden">
                <div className="p-4 border-b border-surface-100">
                    <h2 className="text-base font-bold text-surface-800">Employee Attendance</h2>
                    <p className="text-xs text-surface-500 mt-1">Employee-wise present, absent, leave, and attendance rate.</p>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead className="bg-surface-50 border-b border-surface-200">
                            <tr>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Employee</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Department</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Present</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Absent</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Leave</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Rate</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-surface-100">
                            {employeeRows.map((row) => (
                                <tr key={`${row.employee || row.employeeName}-${row.total}`}>
                                    <td className="px-4 py-3 font-medium text-surface-800">{row.employeeName}</td>
                                    <td className="px-4 py-3 text-surface-600">{row.department || '-'}</td>
                                    <td className="px-4 py-3 text-emerald-600 font-medium">{row.present || 0}</td>
                                    <td className="px-4 py-3 text-red-600 font-medium">{row.absent || 0}</td>
                                    <td className="px-4 py-3 text-amber-600 font-medium">{row.leave || 0}</td>
                                    <td className="px-4 py-3 font-semibold text-surface-800">{row.attendanceRate || 0}%</td>
                                </tr>
                            ))}
                            {employeeRows.length === 0 && (
                                <tr><td colSpan="6" className="px-4 py-6 text-center text-surface-500">No attendance records found.</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default AttendanceReports;

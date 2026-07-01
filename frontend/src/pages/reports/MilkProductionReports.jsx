/**
 * MilkProductionReports - Milk production analytics from MilkRecord history.
 */
import { useState, useEffect } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';
import ChartCard from '../../components/ui/ChartCard';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import ReportExportActions from '../../components/ui/ReportExportActions';
import reportService from '../../services/reportService';

const periodOptions = [
    { value: 'last_10_days', label: 'Last 10 Days' },
    { value: 'this_month', label: 'This Month' },
    { value: 'last_month', label: 'Last Month' },
    { value: 'this_year', label: 'This Year' },
    { value: 'last_year', label: 'Last Year' },
];

const MilkProductionReports = () => {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [period, setPeriod] = useState('this_month');

    useEffect(() => {
        let isMounted = true;
        const fetch = async () => {
            setLoading(true);
            try {
                const report = await reportService.getMilkProductionReport({ period });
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

    const dailyRows = data?.dailyData || [];
    const monthlyRows = data?.monthlyData || [];
    const shiftRows = data?.shiftRows || [];
    const qualityRows = data?.qualityRows || [];
    const producerRows = data?.topProducers || [];
    const summary = [
        { label: 'Total Production', value: `${data?.totalLiters || 0} L` },
        { label: 'Average Daily', value: `${data?.avgDaily || 0} L` },
        { label: 'Producing Animals', value: data?.producingAnimalCount || 0 },
        { label: 'Milk Records', value: data?.recordCount || 0 },
    ];
    const dailyColumns = [
        { header: 'Date', key: 'date' },
        { header: 'Liters', value: (row) => row.liters || 0 },
        { header: 'Records', key: 'records' },
    ];
    const producerColumns = [
        { header: 'Animal', value: (row) => row.name || row.tag || '-' },
        { header: 'Breed', value: (row) => row.breed || '-' },
        { header: 'Total Liters', value: (row) => row.totalLiters || 0 },
        { header: 'Average L/Day', value: (row) => row.avg || 0 },
        { header: 'Production Days', key: 'productionDays' },
        { header: 'Status', value: (row) => row.status || '-' },
    ];
    const shiftColumns = [
        { header: 'Shift', key: 'label' },
        { header: 'Liters', value: (row) => row.liters || 0 },
        { header: 'Records', key: 'records' },
    ];
    const qualityColumns = [
        { header: 'Quality', key: 'label' },
        { header: 'Liters', value: (row) => row.liters || 0 },
        { header: 'Records', key: 'records' },
    ];

    return (
        <div className="space-y-6 animate-fade-in-up">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-surface-800">Milk Production Reports</h1>
                    <p className="text-surface-500 text-sm">
                        MilkRecord-based production, shift, quality, and top producer insights for {data?.period?.label || 'selected period'}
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
                        reportTitle="Milk Production Report"
                        reportSubtitle={`Milk production, shift, quality, and top producers - ${data?.period?.label || ''}`}
                        summary={summary}
                        sections={[
                            { title: 'Daily Production', columns: dailyColumns, rows: dailyRows },
                            { title: 'Top Producing Animals', columns: producerColumns, rows: producerRows },
                            { title: 'Shift Production', columns: shiftColumns, rows: shiftRows },
                            { title: 'Quality Production', columns: qualityColumns, rows: qualityRows },
                        ]}
                        csvFilename="milk-production-report"
                        csvColumns={dailyColumns}
                        csvRows={dailyRows}
                    />
                </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-5">
                    <p className="text-surface-500 text-sm">Total Production</p>
                    <p className="text-3xl font-bold text-primary-600">{data?.totalLiters || 0} L</p>
                </div>
                <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-5">
                    <p className="text-surface-500 text-sm">Avg Daily</p>
                    <p className="text-3xl font-bold text-accent-600">{data?.avgDaily || 0} L</p>
                </div>
                <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-5">
                    <p className="text-surface-500 text-sm">Producing Animals</p>
                    <p className="text-3xl font-bold text-emerald-600">{data?.producingAnimalCount || 0}</p>
                </div>
                <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-5">
                    <p className="text-surface-500 text-sm">Milk Records</p>
                    <p className="text-3xl font-bold text-surface-800">{data?.recordCount || 0}</p>
                </div>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                <ChartCard title="Daily Milk Production" subtitle={data?.period?.label || 'Selected period'}>
                    <ResponsiveContainer width="100%" height={300}>
                        <AreaChart data={dailyRows}>
                            <defs>
                                <linearGradient id="milkGrad3" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                                </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                            <XAxis dataKey="date" tick={{ fontSize: 11 }} stroke="#94a3b8" />
                            <YAxis tick={{ fontSize: 11 }} stroke="#94a3b8" />
                            <Tooltip contentStyle={{ borderRadius: 12, border: 'none' }} />
                            <Area type="monotone" dataKey="liters" name="Liters" stroke="#10b981" strokeWidth={2.5} fill="url(#milkGrad3)" />
                        </AreaChart>
                    </ResponsiveContainer>
                </ChartCard>

                <ChartCard title="Monthly Milk Production" subtitle="Production totals by month">
                    <ResponsiveContainer width="100%" height={300}>
                        <BarChart data={monthlyRows}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                            <XAxis dataKey="month" tick={{ fontSize: 11 }} stroke="#94a3b8" />
                            <YAxis tick={{ fontSize: 11 }} stroke="#94a3b8" />
                            <Tooltip contentStyle={{ borderRadius: 12, border: 'none' }} />
                            <Bar dataKey="liters" name="Liters" fill="#0f766e" radius={[6, 6, 0, 0]} />
                        </BarChart>
                    </ResponsiveContainer>
                </ChartCard>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                <div className="xl:col-span-2 bg-white rounded-xl shadow-sm border border-surface-200 p-5">
                    <h3 className="text-lg font-semibold text-surface-800 mb-4">Top Producing Animals</h3>
                    <div className="space-y-3">
                        {producerRows.length === 0 ? (
                            <p className="text-sm text-surface-400">No producer data found</p>
                        ) : producerRows.map((p, i) => (
                            <div key={p._id || p.animalId || i} className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between p-3 rounded-lg bg-surface-50">
                                <div className="flex items-center gap-3 min-w-0">
                                    <span className="w-8 h-8 rounded-full bg-primary-100 text-primary-700 flex items-center justify-center text-sm font-bold">#{i + 1}</span>
                                    <div className="min-w-0">
                                        <p className="text-sm font-medium text-surface-700 truncate">{p.name || p.tag || '-'}</p>
                                        <p className="text-xs text-surface-400">{p.breed || '-'} / {p.productionDays || 0} days</p>
                                    </div>
                                </div>
                                <div className="text-left sm:text-right">
                                    <p className="text-lg font-bold text-primary-600">{p.totalLiters || 0} L</p>
                                    <p className="text-xs text-surface-500">{p.avg || 0} L/day avg</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="space-y-6">
                    <div className="bg-white rounded-xl shadow-sm border border-surface-200 overflow-hidden">
                        <div className="p-4 border-b border-surface-100">
                            <h2 className="text-base font-bold text-surface-800">Shift Production</h2>
                        </div>
                        <table className="w-full text-sm">
                            <tbody className="divide-y divide-surface-100">
                                {shiftRows.map((row) => (
                                    <tr key={row.shift}>
                                        <td className="px-4 py-3 text-surface-700">{row.label}</td>
                                        <td className="px-4 py-3 font-semibold text-primary-700">{row.liters || 0} L</td>
                                        <td className="px-4 py-3 text-surface-500">{row.records || 0}</td>
                                    </tr>
                                ))}
                                {shiftRows.length === 0 && (
                                    <tr><td colSpan="3" className="px-4 py-6 text-center text-surface-500">No shift data found.</td></tr>
                                )}
                            </tbody>
                        </table>
                    </div>

                    <div className="bg-white rounded-xl shadow-sm border border-surface-200 overflow-hidden">
                        <div className="p-4 border-b border-surface-100">
                            <h2 className="text-base font-bold text-surface-800">Quality Production</h2>
                        </div>
                        <table className="w-full text-sm">
                            <tbody className="divide-y divide-surface-100">
                                {qualityRows.map((row) => (
                                    <tr key={row.quality}>
                                        <td className="px-4 py-3 text-surface-700">{row.label}</td>
                                        <td className="px-4 py-3 font-semibold text-primary-700">{row.liters || 0} L</td>
                                        <td className="px-4 py-3 text-surface-500">{row.records || 0}</td>
                                    </tr>
                                ))}
                                {qualityRows.length === 0 && (
                                    <tr><td colSpan="3" className="px-4 py-6 text-center text-surface-500">No quality data found.</td></tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-surface-200 overflow-hidden">
                <div className="p-4 border-b border-surface-100">
                    <h2 className="text-base font-bold text-surface-800">Daily Production Data</h2>
                    <p className="text-xs text-surface-500 mt-1">Daily liters and number of milk records.</p>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead className="bg-surface-50 border-b border-surface-200">
                            <tr>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Date</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Liters</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase">Records</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-surface-100">
                            {dailyRows.length === 0 ? (
                                <tr><td colSpan={3} className="px-4 py-8 text-center text-surface-400">No milk production data found</td></tr>
                            ) : dailyRows.map((row) => (
                                <tr key={row.key || row.date}>
                                    <td className="px-4 py-3 text-surface-700">{row.date}</td>
                                    <td className="px-4 py-3 text-primary-700 font-semibold">{row.liters || 0} L</td>
                                    <td className="px-4 py-3 text-surface-600">{row.records || 0}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default MilkProductionReports;

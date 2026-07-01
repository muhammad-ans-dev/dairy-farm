/**
 * MilkProductionEntry — Record daily milk and monitor the latest 10-day trend.
 */
import { useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { toast } from 'react-toastify';
import FormField from '../../components/ui/FormField';
import ChartCard from '../../components/ui/ChartCard';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import animalService from '../../services/animalService';
import reportService from '../../services/reportService';

const todayInput = () => {
    const now = new Date();
    const localDate = new Date(now.getTime() - (now.getTimezoneOffset() * 60 * 1000));
    return localDate.toISOString().split('T')[0];
};

const formatPeriodDate = (value) => {
    if (!value) return '';
    return new Date(value).toLocaleDateString('en-PK', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        timeZone: 'UTC',
    });
};

const MilkProductionEntry = () => {
    const { register, handleSubmit, formState: { errors }, reset } = useForm({
        defaultValues: {
            date: todayInput(),
            shift: 'morning',
            quality: 'A',
        },
    });
    const [animals, setAnimals] = useState([]);
    const [milkData, setMilkData] = useState(null);
    const [animalsLoading, setAnimalsLoading] = useState(true);
    const [reportLoading, setReportLoading] = useState(true);
    const [animalsError, setAnimalsError] = useState('');
    const [reportError, setReportError] = useState('');
    const [saving, setSaving] = useState(false);

    const loadAnimals = useCallback(async () => {
        setAnimalsLoading(true);
        setAnimalsError('');
        try {
            setAnimals(await animalService.getMilkEligible());
        } catch (error) {
            setAnimals([]);
            setAnimalsError(error.response?.data?.message || 'Could not load eligible animals.');
        } finally {
            setAnimalsLoading(false);
        }
    }, []);

    const loadReport = useCallback(async () => {
        setReportLoading(true);
        setReportError('');
        try {
            const report = await reportService.getMilkProductionReport(
                { period: 'last_10_days' },
                { skipErrorToast: true }
            );
            setMilkData(report);
        } catch (error) {
            setReportError(error.response?.data?.message || 'Could not load milk production analytics.');
        } finally {
            setReportLoading(false);
        }
    }, []);

    useEffect(() => {
        loadAnimals();
        loadReport();
    }, [loadAnimals, loadReport]);

    const onSubmit = async (data) => {
        if (animals.length === 0) {
            toast.error('No eligible active female animal is available for milk recording.');
            return;
        }

        setSaving(true);
        try {
            await animalService.addMilkRecord(data);
            toast.success('Milk production recorded!');
            reset({
                animalId: '',
                date: todayInput(),
                quantity: '',
                shift: 'morning',
                quality: 'A',
            });
            await Promise.all([loadAnimals(), loadReport()]);
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed to record production');
        } finally {
            setSaving(false);
        }
    };

    if (animalsLoading && reportLoading) return <LoadingSpinner fullPage />;

    return (
        <div className="space-y-6 animate-fade-in-up">
            <div>
                <h1 className="text-2xl font-bold text-surface-800">Milk Production</h1>
                <p className="text-surface-500 text-sm">Record daily milk production and monitor recent performance</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-6">
                    <h2 className="text-lg font-semibold text-surface-800 mb-4">New Entry</h2>
                    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                        <FormField
                            label="Animal"
                            name="animalId"
                            type="select"
                            register={register}
                            errors={errors}
                            required
                            disabled={animalsLoading || animals.length === 0}
                            options={animals.map((animal) => ({
                                value: animal._id,
                                label: `${animal.tag} — ${animal.name}${animal.branch?.name ? ` (${animal.branch.name})` : ''}`,
                            }))}
                        />

                        {animalsLoading && (
                            <p className="text-xs text-surface-500">Loading eligible animals...</p>
                        )}

                        {!animalsLoading && animalsError && (
                            <div className="rounded-xl border border-red-200 bg-red-50 p-3">
                                <p className="text-sm text-red-700">{animalsError}</p>
                                <button type="button" onClick={loadAnimals} className="mt-2 text-xs font-semibold text-red-700 underline">
                                    Try again
                                </button>
                            </div>
                        )}

                        {!animalsLoading && !animalsError && animals.length === 0 && (
                            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3">
                                <p className="text-sm font-semibold text-amber-800">No eligible animals found</p>
                                <p className="mt-1 text-xs text-amber-700">
                                    Milk can be recorded only for active female animals assigned to an active branch.
                                </p>
                            </div>
                        )}

                        <FormField label="Date" name="date" type="date" register={register} errors={errors} required />
                        <FormField
                            label="Quantity (Liters)"
                            name="quantity"
                            type="number"
                            min="0.1"
                            step="0.1"
                            register={register}
                            errors={errors}
                            required
                            placeholder="e.g. 25"
                        />
                        <FormField
                            label="Shift"
                            name="shift"
                            type="select"
                            register={register}
                            errors={errors}
                            required
                            options={[
                                { value: 'morning', label: 'Morning' },
                                { value: 'evening', label: 'Evening' },
                            ]}
                        />
                        <FormField
                            label="Quality Grade"
                            name="quality"
                            type="select"
                            register={register}
                            errors={errors}
                            options={[
                                { value: 'A', label: 'Grade A' },
                                { value: 'B', label: 'Grade B' },
                                { value: 'C', label: 'Grade C' },
                            ]}
                        />
                        <button
                            type="submit"
                            disabled={saving || animalsLoading || animals.length === 0}
                            className="w-full py-2.5 bg-primary-600 text-white rounded-xl font-semibold hover:bg-primary-700 disabled:opacity-60"
                        >
                            {saving ? 'Recording...' : 'Record Production'}
                        </button>
                    </form>
                </div>

                <div className="space-y-6">
                    <ChartCard
                        title="Production Trend"
                        subtitle={
                            milkData?.period?.from && milkData?.period?.to
                                ? `${formatPeriodDate(milkData.period.from)} – ${formatPeriodDate(milkData.period.to)}`
                                : 'Last 10 days'
                        }
                    >
                        {reportLoading ? (
                            <div className="flex h-[200px] items-center justify-center"><LoadingSpinner /></div>
                        ) : reportError ? (
                            <div className="flex h-[200px] flex-col items-center justify-center rounded-xl border border-red-100 bg-red-50 px-4 text-center">
                                <p className="text-sm text-red-700">{reportError}</p>
                                <button type="button" onClick={loadReport} className="mt-2 text-xs font-semibold text-red-700 underline">
                                    Reload report
                                </button>
                            </div>
                        ) : (
                            <ResponsiveContainer width="100%" height={200}>
                                <AreaChart data={milkData?.dailyData || []}>
                                    <defs>
                                        <linearGradient id="milkGrad2" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                                            <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                                    <XAxis dataKey="date" tick={{ fontSize: 10 }} stroke="#94a3b8" />
                                    <YAxis tick={{ fontSize: 10 }} stroke="#94a3b8" />
                                    <Tooltip />
                                    <Area type="monotone" dataKey="liters" stroke="#10b981" strokeWidth={2} fill="url(#milkGrad2)" />
                                </AreaChart>
                            </ResponsiveContainer>
                        )}
                    </ChartCard>

                    <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-5">
                        <h3 className="text-base font-semibold text-surface-800 mb-3">Top Producers</h3>
                        <div className="space-y-3">
                            {!reportLoading && !reportError && (milkData?.topProducers?.length || 0) === 0 && (
                                <p className="rounded-lg bg-surface-50 p-3 text-sm text-surface-500">
                                    No milk production was recorded in this 10-day period.
                                </p>
                            )}
                            {milkData?.topProducers?.map((producer, index) => (
                                <div
                                    key={producer._id || producer.animalId || index}
                                    className="flex items-center justify-between p-3 rounded-lg bg-surface-50"
                                >
                                    <div className="flex items-center gap-3">
                                        <span className="w-7 h-7 rounded-full bg-primary-100 text-primary-700 flex items-center justify-center text-xs font-bold">
                                            #{index + 1}
                                        </span>
                                        <div>
                                            <p className="text-sm font-medium text-surface-700">{producer.name}</p>
                                            <p className="text-xs text-surface-400">{producer.breed}</p>
                                        </div>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-sm font-bold text-primary-600">{producer.avg} L/day</p>
                                        <p className="text-xs text-surface-400">
                                            {producer.productionDays} {producer.productionDays === 1 ? 'day' : 'days'} recorded
                                        </p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default MilkProductionEntry;

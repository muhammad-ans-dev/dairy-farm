/**
 * AnimalProfile — Compact and aesthetic dashboard profile page for a single animal
 */
import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import StatusBadge from '../../components/ui/StatusBadge';
import animalService from '../../services/animalService';
import { useRoutePrefix } from '../../hooks/useRoutePrefix';

const AnimalProfile = () => {
    const { id } = useParams();
    const prefix = useRoutePrefix();
    const [loading, setLoading] = useState(true);
    const [profileData, setProfileData] = useState(null);
    const [activeTab, setActiveTab] = useState('overview');

    useEffect(() => {
        const fetchProfile = async () => {
            try {
                const data = await animalService.getProfile(id);
                setProfileData(data);
            } catch (err) {
                console.error(err);
                toast.error('Failed to load animal profile');
            } finally {
                setLoading(false);
            }
        };
        fetchProfile();
    }, [id]);

    if (loading) return <LoadingSpinner fullPage />;

    if (!profileData) {
        return (
            <div className="text-center py-16 bg-white rounded-2xl border border-surface-200">
                <span className="text-5xl block mb-3">🐄</span>
                <h3 className="text-lg font-bold text-surface-700">Animal not found</h3>
                <Link to={`${prefix}/animals`} className="mt-4 inline-block text-primary-600 hover:underline">Back to Animals</Link>
            </div>
        );
    }

    const { animal, recentMilk, healthRecords, vaccinations, derivedStats } = profileData;

    return (
        <div className="space-y-6 animate-fade-in-up">
            {/* Breadcrumbs & Back */}
            <div>
                <Link to={`${prefix}/animals`} className="inline-flex items-center gap-1.5 text-sm text-surface-500 hover:text-primary-600 transition-colors mb-4">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
                    Back to Animals List
                </Link>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-xl bg-primary-50 flex items-center justify-center text-2xl shadow-sm">🐄</div>
                        <div>
                            <div className="flex items-center gap-2">
                                <h1 className="text-2xl font-bold text-surface-800">{animal.name || 'Unnamed'}</h1>
                                <span className="font-mono text-sm font-semibold bg-surface-100 text-surface-600 px-2.5 py-0.5 rounded-lg border border-surface-200">{animal.tag}</span>
                            </div>
                            <p className="text-surface-500 text-sm mt-0.5">{animal.breed} — {animal.age} Years Old</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        <Link to={`${prefix}/animals/edit/${animal._id}`} className="px-4 py-2 bg-white border border-surface-200 text-surface-700 rounded-xl text-sm font-medium hover:bg-surface-50 transition-all shadow-sm">Edit Details</Link>
                    </div>
                </div>
            </div>

            {/* Top Cards: Core Stats & Derived Stats */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white rounded-xl border border-surface-200 p-4 shadow-sm space-y-2">
                    <p className="text-[10px] text-surface-400 font-semibold uppercase tracking-wider">Status &amp; Health</p>
                    <div className="flex flex-col gap-1.5">
                        <div className="flex items-center gap-2 justify-between">
                            <span className="text-xs text-surface-500">Gender</span>
                            <span className="text-xs font-semibold text-surface-700">{animal.gender}</span>
                        </div>
                        <div className="flex items-center gap-2 justify-between">
                            <span className="text-xs text-surface-500">Status</span>
                            <StatusBadge status={animal.status} />
                        </div>
                        <div className="flex items-center gap-2 justify-between">
                            <span className="text-xs text-surface-500">Health</span>
                            <StatusBadge status={animal.healthStatus} />
                        </div>
                    </div>
                </div>

                <div className="bg-white rounded-xl border border-surface-200 p-4 shadow-sm space-y-2">
                    <p className="text-[10px] text-surface-400 font-semibold uppercase tracking-wider">Production Status</p>
                    <div className="flex flex-col gap-1.5">
                        <div className="flex items-center gap-2 justify-between">
                            <span className="text-xs text-surface-500">Latest Sync</span>
                            <span className="text-xs font-bold text-primary-600">{animal.milkProduction || 0} L/day</span>
                        </div>
                        <div className="flex items-center gap-2 justify-between">
                            <span className="text-xs text-surface-500">Recent Avg</span>
                            <span className="text-xs font-bold text-emerald-600">{derivedStats.recentDailyAverage || 0} L/day</span>
                        </div>
                        <div className="flex items-center gap-2 justify-between">
                            <span className="text-xs text-surface-500">Weight</span>
                            <span className="text-xs font-semibold text-surface-700">{animal.weight ? `${animal.weight} kg` : '—'}</span>
                        </div>
                    </div>
                </div>

                <div className="bg-white rounded-xl border border-surface-200 p-4 shadow-sm space-y-2">
                    <p className="text-[10px] text-surface-400 font-semibold uppercase tracking-wider">Latest Health State</p>
                    {derivedStats.latestHealthCondition ? (
                        <div className="space-y-1">
                            <p className="text-sm font-semibold text-surface-800 truncate">{derivedStats.latestHealthCondition.condition}</p>
                            <p className="text-[10px] text-surface-400">
                                On {new Date(derivedStats.latestHealthCondition.date).toLocaleDateString()}
                            </p>
                        </div>
                    ) : (
                        <p className="text-xs text-surface-400 italic">No health records logged</p>
                    )}
                </div>

                <div className="bg-white rounded-xl border border-surface-200 p-4 shadow-sm space-y-2">
                    <p className="text-[10px] text-surface-400 font-semibold uppercase tracking-wider">Next Vaccination</p>
                    {derivedStats.nextVaccinationDue ? (
                        <div className="space-y-1">
                            <div className="flex items-center gap-1.5 justify-between">
                                <span className="text-xs font-semibold text-surface-700">
                                    {new Date(derivedStats.nextVaccinationDue).toLocaleDateString()}
                                </span>
                                {derivedStats.isVaccinationOverdue && (
                                    <span className="px-1.5 py-0.5 text-[9px] font-bold bg-red-100 text-red-600 rounded">OVERDUE</span>
                                )}
                            </div>
                            <p className="text-[10px] text-surface-400">Scheduled Date</p>
                        </div>
                    ) : (
                        <p className="text-xs text-surface-400 italic">No scheduled vaccine</p>
                    )}
                </div>
            </div>

            {/* Tabs Selector */}
            <div className="flex items-center gap-1 bg-surface-100 rounded-xl p-1 w-full border border-surface-200 overflow-x-auto">
                {[
                    { id: 'overview', label: '📊 Overview' },
                    { id: 'milk', label: '🥛 Milk History' },
                    { id: 'health', label: '🏥 Health Checks' },
                    { id: 'vaccinations', label: '💉 Vaccinations' },
                ].map(tab => (
                    <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className={`py-2 px-4 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${activeTab === tab.id
                            ? 'bg-white text-surface-800 shadow-sm border border-surface-200'
                            : 'text-surface-500 hover:text-surface-700'
                        }`}
                    >
                        {tab.label}
                    </button>
                ))}
            </div>

            {/* Tab Contents */}
            <div className="bg-white rounded-xl border border-surface-200 p-5 shadow-sm min-h-[300px]">
                {activeTab === 'overview' && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-fade-in-up">
                        <div className="space-y-4">
                            <h3 className="text-sm font-bold text-surface-800 border-b border-surface-100 pb-2">Livestock Details</h3>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <p className="text-[10px] text-surface-400 uppercase font-semibold">Breed</p>
                                    <p className="text-sm font-medium text-surface-700">{animal.breed}</p>
                                </div>
                                <div>
                                    <p className="text-[10px] text-surface-400 uppercase font-semibold">Age</p>
                                    <p className="text-sm font-medium text-surface-700">{animal.age} Years</p>
                                </div>
                                <div>
                                    <p className="text-[10px] text-surface-400 uppercase font-semibold">Gender</p>
                                    <p className="text-sm font-medium text-surface-700">{animal.gender}</p>
                                </div>
                                <div>
                                    <p className="text-[10px] text-surface-400 uppercase font-semibold">Weight</p>
                                    <p className="text-sm font-medium text-surface-700">{animal.weight ? `${animal.weight} kg` : '—'}</p>
                                </div>
                                <div>
                                    <p className="text-[10px] text-surface-400 uppercase font-semibold">Branch Location</p>
                                    <p className="text-sm font-medium text-surface-700">
                                        {animal.branch?.name ? `${animal.branch.name} (${animal.branch.location || ''})` : 'Unassigned'}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-[10px] text-surface-400 uppercase font-semibold">Sync Date</p>
                                    <p className="text-sm font-medium text-surface-700">
                                        {animal.updatedAt ? new Date(animal.updatedAt).toLocaleDateString() : '—'}
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div className="space-y-4">
                            <h3 className="text-sm font-bold text-surface-800 border-b border-surface-100 pb-2">Derived Metrics</h3>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <p className="text-[10px] text-surface-400 uppercase font-semibold">Last Recorded Yield</p>
                                    <p className="text-sm font-bold text-primary-600">
                                        {derivedStats.lastMilkEntry ? `${derivedStats.lastMilkEntry.quantity} L` : '—'}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-[10px] text-surface-400 uppercase font-semibold">Most Recent Daily Sum</p>
                                    <p className="text-sm font-bold text-emerald-600">
                                        {derivedStats.recentDailyTotal ? `${derivedStats.recentDailyTotal} L` : '—'}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-[10px] text-surface-400 uppercase font-semibold">Last Entry Shift</p>
                                    <p className="text-sm font-medium text-surface-700 capitalize">
                                        {derivedStats.lastMilkEntry ? derivedStats.lastMilkEntry.shift : '—'}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-[10px] text-surface-400 uppercase font-semibold">Last Entry Date</p>
                                    <p className="text-sm font-medium text-surface-700">
                                        {derivedStats.lastMilkEntry ? new Date(derivedStats.lastMilkEntry.date).toLocaleDateString() : '—'}
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {activeTab === 'milk' && (
                    <div className="space-y-3 animate-fade-in-up">
                        <h3 className="text-sm font-bold text-surface-800 pb-2">Recent Milk Records (Max 10)</h3>
                        {recentMilk.length === 0 ? (
                            <p className="text-xs text-surface-400 italic py-4">No milk records entered for this animal</p>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-xs border-collapse">
                                    <thead>
                                        <tr className="border-b border-surface-200 text-surface-400 uppercase font-semibold">
                                            <th className="py-2.5">Date</th>
                                            <th className="py-2.5">Shift</th>
                                            <th className="py-2.5">Yield (Liters)</th>
                                            <th className="py-2.5">Quality Remarks</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-surface-100">
                                        {recentMilk.map(r => (
                                            <tr key={r._id} className="text-surface-700">
                                                <td className="py-2.5 font-medium">{new Date(r.date).toLocaleDateString()}</td>
                                                <td className="py-2.5 capitalize">{r.shift}</td>
                                                <td className="py-2.5 font-bold text-primary-600">{r.quantity} L</td>
                                                <td className="py-2.5 text-surface-500">{r.quality || 'Standard'}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                )}

                {activeTab === 'health' && (
                    <div className="space-y-4 animate-fade-in-up">
                        <h3 className="text-sm font-bold text-surface-800 pb-2">Health Logs</h3>
                        {healthRecords.length === 0 ? (
                            <p className="text-xs text-surface-400 italic py-4">No medical health logs recorded</p>
                        ) : (
                            <div className="space-y-3">
                                {healthRecords.map(h => (
                                    <div key={h._id} className="p-3 bg-surface-50 rounded-xl border border-surface-200 space-y-2">
                                        <div className="flex items-center justify-between">
                                            <span className="text-xs font-bold text-surface-700">{h.condition}</span>
                                            <span className="text-[10px] text-surface-400">{new Date(h.date).toLocaleDateString()}</span>
                                        </div>
                                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                                            <div>
                                                <span className="text-[9px] text-surface-400 block uppercase font-semibold">Treatment</span>
                                                <span className="text-surface-700">{h.treatment || '—'}</span>
                                            </div>
                                            <div>
                                                <span className="text-[9px] text-surface-400 block uppercase font-semibold">Doctor Name</span>
                                                <span className="text-surface-700">{h.doctorName || h.veterinarian || '—'}</span>
                                            </div>
                                            <div>
                                                <span className="text-[9px] text-surface-400 block uppercase font-semibold">Dosage</span>
                                                <span className="text-surface-700">{h.dosage || '—'}</span>
                                            </div>
                                            <div>
                                                <span className="text-[9px] text-surface-400 block uppercase font-semibold">Medicine Vendor</span>
                                                <span className="text-surface-700">{h.medicineVendor?.name || '—'}</span>
                                            </div>
                                            <div>
                                                <span className="text-[9px] text-surface-400 block uppercase font-semibold">Cost (PKR)</span>
                                                <span className="text-emerald-600 font-bold">{h.treatmentCost !== undefined ? `PKR ${h.treatmentCost}` : '—'}</span>
                                            </div>
                                            <div>
                                                <span className="text-[9px] text-surface-400 block uppercase font-semibold">Follow-up</span>
                                                <span className="text-surface-700 font-medium">{h.followUpDate ? new Date(h.followUpDate).toLocaleDateString() : '—'}</span>
                                            </div>
                                        </div>
                                        {h.notes && <p className="text-xs text-surface-500 italic mt-1.5 border-t border-surface-200/60 pt-1">📝 {h.notes}</p>}
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {activeTab === 'vaccinations' && (
                    <div className="space-y-4 animate-fade-in-up">
                        <h3 className="text-sm font-bold text-surface-800 pb-2">Vaccination Schedule &amp; Logs</h3>
                        {vaccinations.length === 0 ? (
                            <p className="text-xs text-surface-400 italic py-4">No vaccination logs recorded</p>
                        ) : (
                            <div className="space-y-3">
                                {vaccinations.map(v => {
                                    const isDueOverdue = v.nextDueDate && new Date(v.nextDueDate) < new Date();
                                    return (
                                        <div key={v._id} className={`p-3 rounded-xl border space-y-2 ${isDueOverdue ? 'bg-red-50/20 border-red-200' : 'bg-surface-50 border-surface-200'}`}>
                                            <div className="flex items-center justify-between">
                                                <div className="flex items-center gap-2">
                                                    <span className="text-xs font-bold text-surface-700">{v.vaccineName}</span>
                                                    {isDueOverdue && (
                                                        <span className="px-1.5 py-0.5 text-[8px] font-bold bg-red-100 text-red-600 rounded">OVERDUE</span>
                                                    )}
                                                </div>
                                                <span className="text-[10px] text-surface-400">{new Date(v.date).toLocaleDateString()}</span>
                                            </div>
                                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                                                <div>
                                                    <span className="text-[9px] text-surface-400 block uppercase font-semibold">Manufacturer</span>
                                                    <span className="text-surface-700">{v.vaccineManufacturer || '—'}</span>
                                                </div>
                                                <div>
                                                    <span className="text-[9px] text-surface-400 block uppercase font-semibold">Batch No</span>
                                                    <span className="text-surface-700 font-mono">{v.batchNo || '—'}</span>
                                                </div>
                                                <div>
                                                    <span className="text-[9px] text-surface-400 block uppercase font-semibold">Dosage</span>
                                                    <span className="text-surface-700">{v.dosage || '—'}</span>
                                                </div>
                                                <div>
                                                    <span className="text-[9px] text-surface-400 block uppercase font-semibold">Medicine Vendor</span>
                                                    <span className="text-surface-700">{v.medicineVendor?.name || '—'}</span>
                                                </div>
                                                <div>
                                                    <span className="text-[9px] text-surface-400 block uppercase font-semibold">Cost (PKR)</span>
                                                    <span className="text-emerald-600 font-bold">{v.cost !== undefined ? `PKR ${v.cost}` : '—'}</span>
                                                </div>
                                                <div>
                                                    <span className="text-[9px] text-surface-400 block uppercase font-semibold">Next Due Date</span>
                                                    <span className={`font-semibold ${isDueOverdue ? 'text-red-600' : 'text-surface-700'}`}>
                                                        {v.nextDueDate ? new Date(v.nextDueDate).toLocaleDateString() : '—'}
                                                    </span>
                                                </div>
                                            </div>
                                            {v.notes && <p className="text-xs text-surface-500 italic mt-1.5 border-t border-surface-200/60 pt-1">📝 {v.notes}</p>}
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};

export default AnimalProfile;

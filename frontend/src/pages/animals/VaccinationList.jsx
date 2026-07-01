/**
 * VaccinationList — View and manage animal vaccination records
 */
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import { motion } from 'framer-motion';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import vaccinationService from '../../services/vaccinationService';
import { useAuth } from '../../hooks/useAuth';
import { useRoutePrefix } from '../../hooks/useRoutePrefix';

const VaccinationList = () => {
    const prefix = useRoutePrefix();
  const { adminUser } = useAuth();
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [deleteId, setDeleteId] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const data = await vaccinationService.getAll();
        setRecords(data);
      } catch { toast.error('Failed to load vaccination records'); }
      finally { setLoading(false); }
    };
    fetchData();
  }, []);

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await vaccinationService.delete(deleteId);
      setRecords((prev) => prev.filter((r) => r._id !== deleteId));
      toast.success('Record deleted');
    } catch { toast.error('Failed to delete'); }
    finally { setDeleteId(null); }
  };

  const filtered = records.filter((r) => {
    const q = search.toLowerCase();
    return (
      (r.animal?.tag || r.animal?.name || '').toLowerCase().includes(q) ||
      (r.vaccineName || '').toLowerCase().includes(q) ||
      (r.doctorName || r.veterinarian || '').toLowerCase().includes(q) ||
      (r.vaccineManufacturer || '').toLowerCase().includes(q)
    );
  });

  const today = new Date();
  const overdue = records.filter(r => r.nextDueDate && new Date(r.nextDueDate) < today).length;
  const upcoming = records.filter(r => {
    if (!r.nextDueDate) return false;
    const due = new Date(r.nextDueDate);
    const diff = (due - today) / (1000 * 60 * 60 * 24);
    return diff >= 0 && diff <= 30;
  }).length;

  if (loading) return <LoadingSpinner fullPage />;

  return (
    <>
    <div className="space-y-6 animate-fade-in-up">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-surface-800">💉 Vaccinations</h1>
          <p className="text-surface-500 text-sm">Track animal vaccination schedules and history</p>
        </div>
        <Link to={`${prefix}/animals/vaccinations/add`} className="px-5 py-2.5 bg-gradient-to-r from-primary-600 to-emerald-600 text-white rounded-xl text-sm font-semibold shadow-md hover:shadow-lg transition-all">
          + Add Vaccination
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-surface-200 p-5 text-center">
          <p className="text-3xl font-bold text-primary-700">{records.length}</p>
          <p className="text-xs text-surface-400 mt-1">Total Vaccinations</p>
        </div>
        <div className="bg-white rounded-xl border border-surface-200 p-5 text-center">
          <p className="text-3xl font-bold text-amber-600">{upcoming}</p>
          <p className="text-xs text-surface-400 mt-1">Due in 30 Days</p>
        </div>
        <div className="bg-white rounded-xl border border-surface-200 p-5 text-center">
          <p className="text-3xl font-bold text-red-600">{overdue}</p>
          <p className="text-xs text-surface-400 mt-1">Overdue</p>
        </div>
      </div>

      {/* Search */}
      <div className="relative">
        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-surface-400">🔍</span>
        <input type="text" value={search} onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by animal, vaccine, manufacturer, or doctor..."
          className="w-full pl-11 pr-4 py-3 bg-white border border-surface-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
        />
      </div>

      {/* Records */}
      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-2xl border border-surface-200">
            <span className="text-5xl block mb-3">💉</span>
            <h3 className="text-lg font-bold text-surface-700">No vaccination records</h3>
            <p className="text-surface-400 text-sm">Start by adding a vaccination entry.</p>
          </div>
        ) : (
          filtered.map((record, i) => {
            const isOverdue = record.nextDueDate && new Date(record.nextDueDate) < today;
            return (
              <motion.div
                key={record._id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                className={`bg-white rounded-xl border p-5 hover:shadow-md transition-shadow ${isOverdue ? 'border-red-200 bg-red-50/30' : 'border-surface-200'}`}
              >
                <div className="flex items-start justify-between animate-fade-in-up">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <span className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center text-sm">🐄</span>
                      <div>
                        <h3 className="text-sm font-bold text-surface-800">{record.animal?.tag || record.animal?.name || 'Unknown'}</h3>
                        <p className="text-[10px] text-surface-400">
                          {new Date(record.date).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}
                        </p>
                      </div>
                      {isOverdue && (
                        <span className="px-2 py-0.5 text-[10px] font-bold bg-red-100 text-red-600 rounded-full">OVERDUE</span>
                      )}
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-3">
                      <div>
                        <p className="text-[10px] text-surface-400 uppercase font-semibold">Vaccine</p>
                        <p className="text-xs text-surface-700 font-medium">{record.vaccineName}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-surface-400 uppercase font-semibold">Doctor / Hospital</p>
                        <p className="text-xs text-surface-700">
                          {record.doctorName || record.veterinarian || '—'} {record.doctorPhone ? `(${record.doctorPhone})` : ''} {record.clinicOrHospitalName ? `@ ${record.clinicOrHospitalName}` : ''}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] text-surface-400 uppercase font-semibold">Manufacturer / Batch</p>
                        <p className="text-xs text-surface-700">
                          {record.vaccineManufacturer || '—'} {record.batchNo ? `(Batch: ${record.batchNo})` : ''}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] text-surface-400 uppercase font-semibold">Dosage</p>
                        <p className="text-xs text-surface-700">{record.dosage || '—'}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-surface-400 uppercase font-semibold">Next Due</p>
                        <p className={`text-xs font-semibold ${isOverdue ? 'text-red-600' : 'text-surface-700'}`}>
                          {record.nextDueDate ? new Date(record.nextDueDate).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : '—'}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] text-surface-400 uppercase font-semibold">Cost</p>
                        <p className="text-xs text-emerald-600 font-bold">
                          {record.cost !== undefined ? `PKR ${record.cost}` : '—'}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] text-surface-400 uppercase font-semibold">Medicine Vendor</p>
                        <p className="text-xs text-surface-700">
                          {record.medicineVendor?.name || record.medicineVendor || '—'}
                        </p>
                      </div>
                    </div>
                    {record.notes && <p className="text-xs text-surface-500 mt-2 italic">📝 {record.notes}</p>}
                  </div>
                  <div className="flex items-center gap-2 ml-4">
                    <Link to={`${prefix}/animals/vaccinations/edit/${record._id}`} className="px-3 py-1.5 text-xs rounded-lg bg-accent-50 text-accent-600 hover:bg-accent-100 font-medium">Edit</Link>
                    {adminUser?.role === 'owner' && (
                      <button onClick={() => setDeleteId(record._id)} className="px-3 py-1.5 text-xs rounded-lg bg-red-50 text-red-600 hover:bg-red-100 font-medium">Delete</button>
                    )}
                  </div>
                </div>
              </motion.div>
            );
          })
        )}
      </div>
    </div>
    <ConfirmDialog isOpen={!!deleteId} onClose={() => setDeleteId(null)} onConfirm={handleDelete} title="Delete Vaccination Record?" message="This vaccination record will be permanently removed." />
    </>
  );
};

export default VaccinationList;

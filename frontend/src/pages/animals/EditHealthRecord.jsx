/**
 * EditHealthRecord — Form to edit an existing health checkup record
 */
import { useState, useEffect } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { toast } from 'react-toastify';
import healthRecordService from '../../services/healthRecordService';
import animalService from '../../services/animalService';
import vendorService from '../../services/vendorService';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import { useRoutePrefix } from '../../hooks/useRoutePrefix';

const EditHealthRecord = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const prefix = useRoutePrefix();
  const { register, handleSubmit, formState: { errors }, reset } = useForm();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [animals, setAnimals] = useState([]);
  const [vendors, setVendors] = useState([]);

  useEffect(() => {
    const load = async () => {
      try {
        const [record, animalList, vendorList] = await Promise.all([
          healthRecordService.getById(id),
          animalService.getAll(),
          vendorService.getAll(),
        ]);
        
        const selectedAnimalId = record.animal?._id || record.animal;

        // Format date for HTML input
        if (record.date) {
          record.date = record.date.split('T')[0];
        }
        if (record.followUpDate) {
          record.followUpDate = record.followUpDate.split('T')[0];
        }
        if (record.animal?._id) {
          record.animal = record.animal._id;
        }
        if (record.medicineVendor?._id) {
          record.medicineVendor = record.medicineVendor._id;
        }
        record.veterinarian = record.veterinarian || record.doctorName || '';

        setAnimals(animalList.filter((animal) => animal.status === 'active' || animal._id === selectedAnimalId));
        const medVendors = vendorList.filter(v => v.category === 'medicine' && v.status === 'active');
        setVendors(medVendors);
        reset(record);
      } catch {
        toast.error('Failed to load details');
        navigate(`${prefix}/animals/health-records`);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id, reset, navigate, prefix]);

  const onSubmit = async (data) => {
    setSaving(true);
    const payload = { ...data };
    if (!payload.medicineVendor) {
      payload.medicineVendor = null;
    }
    if (!payload.followUpDate) {
      payload.followUpDate = null;
    }
    payload.doctorName = payload.veterinarian || '';
    try {
      await healthRecordService.update(id, payload);
      toast.success('Health record updated!');
      navigate(`${prefix}/animals/health-records`);
    } catch {
      toast.error('Failed to update record');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner fullPage />;

  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-fade-in-up">
      <div>
        <Link to={`${prefix}/animals/health-records`} className="inline-flex items-center gap-1.5 text-sm text-surface-500 hover:text-primary-600 transition-colors mb-4">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
          Back to Health Records
        </Link>
        <h1 className="text-2xl font-bold text-surface-800">🏥 Edit Health Record</h1>
        <p className="text-surface-500 text-sm mt-1">Update health checkup details</p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="bg-white rounded-xl border border-surface-200 p-6 shadow-sm space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-surface-700 mb-1.5">Animal *</label>
            <select className="w-full px-4 py-2.5 rounded-xl border border-surface-300 bg-white text-surface-800 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500" {...register('animal', { required: 'Required' })}>
              <option value="">Select animal</option>
              {animals.map(a => <option key={a._id} value={a._id}>{a.tag || a.name} — {a.breed}</option>)}
            </select>
            {errors.animal && <p className="text-red-500 text-xs mt-1">{errors.animal.message}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-surface-700 mb-1.5">Date *</label>
            <input type="date" className="w-full px-4 py-2.5 rounded-xl border border-surface-300 bg-white text-surface-800 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500" {...register('date', { required: 'Required' })} />
            {errors.date && <p className="text-red-500 text-xs mt-1">{errors.date.message}</p>}
          </div>
          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-surface-700 mb-1.5">Condition *</label>
            <input type="text" placeholder="e.g., Fever, Lameness, Routine Checkup" className="w-full px-4 py-2.5 rounded-xl border border-surface-300 bg-white text-surface-800 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500" {...register('condition', { required: 'Required' })} />
            {errors.condition && <p className="text-red-500 text-xs mt-1">{errors.condition.message}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-surface-700 mb-1.5">Treatment</label>
            <input type="text" placeholder="e.g., Antibiotics, Rest" className="w-full px-4 py-2.5 rounded-xl border border-surface-300 bg-white text-surface-800 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500" {...register('treatment')} />
          </div>
          <div>
            <label className="block text-sm font-medium text-surface-700 mb-1.5">Veterinarian / Doctor Name</label>
            <input type="text" placeholder="Dr. Name" className="w-full px-4 py-2.5 rounded-xl border border-surface-300 bg-white text-surface-800 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500" {...register('veterinarian')} />
          </div>
          <div>
            <label className="block text-sm font-medium text-surface-700 mb-1.5">Doctor Phone</label>
            <input type="text" placeholder="Doctor Phone" className="w-full px-4 py-2.5 rounded-xl border border-surface-300 bg-white text-surface-800 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500" {...register('doctorPhone')} />
          </div>
          <div>
            <label className="block text-sm font-medium text-surface-700 mb-1.5">Clinic/Hospital Name</label>
            <input type="text" placeholder="Clinic/Hospital Name" className="w-full px-4 py-2.5 rounded-xl border border-surface-300 bg-white text-surface-800 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500" {...register('clinicOrHospitalName')} />
          </div>
          <div>
            <label className="block text-sm font-medium text-surface-700 mb-1.5">Diagnosis</label>
            <input type="text" placeholder="Diagnosis" className="w-full px-4 py-2.5 rounded-xl border border-surface-300 bg-white text-surface-800 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500" {...register('diagnosis')} />
          </div>
          <div>
            <label className="block text-sm font-medium text-surface-700 mb-1.5">Symptoms</label>
            <input type="text" placeholder="Symptoms" className="w-full px-4 py-2.5 rounded-xl border border-surface-300 bg-white text-surface-800 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500" {...register('symptoms')} />
          </div>
          <div>
            <label className="block text-sm font-medium text-surface-700 mb-1.5">Medicine Name</label>
            <input type="text" placeholder="Medicine Name" className="w-full px-4 py-2.5 rounded-xl border border-surface-300 bg-white text-surface-800 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500" {...register('medicineName')} />
          </div>
          <div>
            <label className="block text-sm font-medium text-surface-700 mb-1.5">Dosage</label>
            <input type="text" placeholder="e.g. 5ml daily" className="w-full px-4 py-2.5 rounded-xl border border-surface-300 bg-white text-surface-800 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500" {...register('dosage')} />
          </div>
          <div>
            <label className="block text-sm font-medium text-surface-700 mb-1.5">Treatment Cost (PKR)</label>
            <input type="number" min="0" placeholder="e.g. 1500" className="w-full px-4 py-2.5 rounded-xl border border-surface-300 bg-white text-surface-800 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500" {...register('treatmentCost')} />
          </div>
          <div>
            <label className="block text-sm font-medium text-surface-700 mb-1.5">Medicine Vendor</label>
            <select className="w-full px-4 py-2.5 rounded-xl border border-surface-300 bg-white text-surface-800 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500" {...register('medicineVendor')}>
              <option value="">No vendor selected</option>
              {vendors.map(v => <option key={v._id} value={v._id}>{v.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-surface-700 mb-1.5">Follow-up Date</label>
            <input type="date" className="w-full px-4 py-2.5 rounded-xl border border-surface-300 bg-white text-surface-800 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500" {...register('followUpDate')} />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-surface-700 mb-1.5">Notes</label>
            <textarea rows={3} placeholder="Additional notes..." className="w-full px-4 py-2.5 rounded-xl border border-surface-300 bg-white text-surface-800 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 resize-none" {...register('notes')} />
          </div>
        </div>
        <div className="flex items-center gap-3 pt-4 border-t border-surface-200">
          <button type="submit" disabled={saving} className="px-6 py-2.5 bg-gradient-to-r from-primary-600 to-emerald-600 text-white rounded-xl text-sm font-semibold disabled:opacity-60 shadow-md">{saving ? 'Saving...' : 'Update Record'}</button>
          <Link to={`${prefix}/animals/health-records`} className="px-6 py-2.5 border border-surface-300 text-surface-600 rounded-xl text-sm font-medium hover:bg-surface-50">Cancel</Link>
        </div>
      </form>
    </div>
  );
};

export default EditHealthRecord;

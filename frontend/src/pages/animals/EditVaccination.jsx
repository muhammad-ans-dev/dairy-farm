/**
 * EditVaccination — Form to edit an existing vaccination record
 */
import { useState, useEffect } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { toast } from 'react-toastify';
import vaccinationService from '../../services/vaccinationService';
import animalService from '../../services/animalService';
import vendorService from '../../services/vendorService';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import { useRoutePrefix } from '../../hooks/useRoutePrefix';

const EditVaccination = () => {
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
          vaccinationService.getById(id),
          animalService.getAll(),
          vendorService.getAll(),
        ]);
        
        const selectedAnimalId = record.animal?._id || record.animal;

        // Format dates for HTML inputs
        if (record.date) {
          record.date = record.date.split('T')[0];
        }
        if (record.nextDueDate) {
          record.nextDueDate = record.nextDueDate.split('T')[0];
        }
        if (record.animal?._id) {
          record.animal = record.animal._id;
        }
        if (record.medicineVendor?._id) {
          record.medicineVendor = record.medicineVendor._id;
        }

        setAnimals(animalList.filter((animal) => animal.status === 'active' || animal._id === selectedAnimalId));
        const medVendors = vendorList.filter(v => v.category === 'medicine' && v.status === 'active');
        setVendors(medVendors);
        reset(record);
      } catch {
        toast.error('Failed to load details');
        navigate(`${prefix}/animals/vaccinations`);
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
    if (!payload.nextDueDate) {
      payload.nextDueDate = null;
    }
    try {
      await vaccinationService.update(id, payload);
      toast.success('Vaccination record updated!');
      navigate(`${prefix}/animals/vaccinations`);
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
        <Link to={`${prefix}/animals/vaccinations`} className="inline-flex items-center gap-1.5 text-sm text-surface-500 hover:text-primary-600 transition-colors mb-4">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
          Back to Vaccinations
        </Link>
        <h1 className="text-2xl font-bold text-surface-800">💉 Edit Vaccination</h1>
        <p className="text-surface-500 text-sm mt-1">Update vaccination record details</p>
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
            <label className="block text-sm font-medium text-surface-700 mb-1.5">Vaccine Name *</label>
            <input type="text" placeholder="e.g., FMD, Anthrax, Brucellosis" className="w-full px-4 py-2.5 rounded-xl border border-surface-300 bg-white text-surface-800 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500" {...register('vaccineName', { required: 'Required' })} />
            {errors.vaccineName && <p className="text-red-500 text-xs mt-1">{errors.vaccineName.message}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-surface-700 mb-1.5">Vaccination Date *</label>
            <input type="date" className="w-full px-4 py-2.5 rounded-xl border border-surface-300 bg-white text-surface-800 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500" {...register('date', { required: 'Required' })} />
            {errors.date && <p className="text-red-500 text-xs mt-1">{errors.date.message}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-surface-700 mb-1.5">Next Due Date</label>
            <input type="date" className="w-full px-4 py-2.5 rounded-xl border border-surface-300 bg-white text-surface-800 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500" {...register('nextDueDate')} />
          </div>
          <div>
            <label className="block text-sm font-medium text-surface-700 mb-1.5">Veterinarian</label>
            <input type="text" placeholder="Dr. Name" className="w-full px-4 py-2.5 rounded-xl border border-surface-300 bg-white text-surface-800 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500" {...register('veterinarian')} />
          </div>

          {/* New fields */}
          <div>
            <label className="block text-sm font-medium text-surface-700 mb-1.5">Doctor Name</label>
            <input type="text" placeholder="Dr. Name" className="w-full px-4 py-2.5 rounded-xl border border-surface-300 bg-white text-surface-800 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500" {...register('doctorName')} />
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
            <label className="block text-sm font-medium text-surface-700 mb-1.5">Vaccine Manufacturer</label>
            <input type="text" placeholder="e.g. Pfizer, Merck" className="w-full px-4 py-2.5 rounded-xl border border-surface-300 bg-white text-surface-800 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500" {...register('vaccineManufacturer')} />
          </div>
          <div>
            <label className="block text-sm font-medium text-surface-700 mb-1.5">Batch No</label>
            <input type="text" placeholder="e.g. B12345" className="w-full px-4 py-2.5 rounded-xl border border-surface-300 bg-white text-surface-800 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500" {...register('batchNo')} />
          </div>
          <div>
            <label className="block text-sm font-medium text-surface-700 mb-1.5">Dosage</label>
            <input type="text" placeholder="e.g. 2ml" className="w-full px-4 py-2.5 rounded-xl border border-surface-300 bg-white text-surface-800 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500" {...register('dosage')} />
          </div>
          <div>
            <label className="block text-sm font-medium text-surface-700 mb-1.5">Cost (PKR)</label>
            <input type="number" min="0" placeholder="e.g. 500" className="w-full px-4 py-2.5 rounded-xl border border-surface-300 bg-white text-surface-800 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500" {...register('cost')} />
          </div>
          <div>
            <label className="block text-sm font-medium text-surface-700 mb-1.5">Medicine Vendor</label>
            <select className="w-full px-4 py-2.5 rounded-xl border border-surface-300 bg-white text-surface-800 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500" {...register('medicineVendor')}>
              <option value="">No vendor selected</option>
              {vendors.map(v => <option key={v._id} value={v._id}>{v.name}</option>)}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-surface-700 mb-1.5">Notes</label>
            <textarea rows={3} placeholder="Additional notes..." className="w-full px-4 py-2.5 rounded-xl border border-surface-300 bg-white text-surface-800 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 resize-none" {...register('notes')} />
          </div>
        </div>
        <div className="flex items-center gap-3 pt-4 border-t border-surface-200">
          <button type="submit" disabled={saving} className="px-6 py-2.5 bg-gradient-to-r from-primary-600 to-emerald-600 text-white rounded-xl text-sm font-semibold disabled:opacity-60 shadow-md">{saving ? 'Saving...' : 'Update Record'}</button>
          <Link to={`${prefix}/animals/vaccinations`} className="px-6 py-2.5 border border-surface-300 text-surface-600 rounded-xl text-sm font-medium hover:bg-surface-50">Cancel</Link>
        </div>
      </form>
    </div>
  );
};

export default EditVaccination;

/**
 * AddVaccination — Form to add a new vaccination record
 */
import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { toast } from 'react-toastify';
import vaccinationService from '../../services/vaccinationService';
import animalService from '../../services/animalService';
import vendorService from '../../services/vendorService';
import { useRoutePrefix } from '../../hooks/useRoutePrefix';

const AddVaccination = () => {
  const navigate = useNavigate();
  const prefix = useRoutePrefix();
  const { register, handleSubmit, formState: { errors } } = useForm();
  const [loading, setLoading] = useState(false);
  const [animals, setAnimals] = useState([]);
  const [vendors, setVendors] = useState([]);

  useEffect(() => {
    animalService.getAll()
      .then((list) => setAnimals(list.filter(
        (animal) => animal.status === 'active' && animal.branch && animal.branch.isActive !== false
      )))
      .catch(() => {});
    vendorService.getAll()
      .then(res => {
        const medVendors = res.filter(v => v.category === 'medicine' && v.status === 'active');
        setVendors(medVendors);
      })
      .catch(() => {});
  }, []);

  const onSubmit = async (data) => {
    setLoading(true);
    const payload = { ...data };
    if (!payload.medicineVendor) {
      delete payload.medicineVendor;
    }
    if (!payload.nextDueDate) {
      delete payload.nextDueDate;
    }
    try {
      await vaccinationService.create(payload);
      toast.success('Vaccination record added!');
      navigate(`${prefix}/animals/vaccinations`);
    } catch (error) { toast.error(error.response?.data?.message || 'Failed to add record'); }
    finally { setLoading(false); }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-fade-in-up">
      <div>
        <Link to={`${prefix}/animals/vaccinations`} className="inline-flex items-center gap-1.5 text-sm text-surface-500 hover:text-primary-600 transition-colors mb-4">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
          Back to Vaccinations
        </Link>
        <h1 className="text-2xl font-bold text-surface-800">💉 Add Vaccination Record</h1>
        <p className="text-surface-500 text-sm mt-1">Record vaccination details &amp; next schedule</p>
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
          <div>
            <label className="block text-sm font-medium text-surface-700 mb-1.5">Vaccine Name *</label>
            <input type="text" placeholder="e.g. FMD Vaccine" className="w-full px-4 py-2.5 rounded-xl border border-surface-300 bg-white text-surface-800 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500" {...register('vaccineName', { required: 'Required' })} />
            {errors.vaccineName && <p className="text-red-500 text-xs mt-1">{errors.vaccineName.message}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-surface-700 mb-1.5">Next Due Date</label>
            <input type="date" className="w-full px-4 py-2.5 rounded-xl border border-surface-300 bg-white text-surface-800 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500" {...register('nextDueDate')} />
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
          <button type="submit" disabled={loading} className="px-6 py-2.5 bg-gradient-to-r from-primary-600 to-emerald-600 text-white rounded-xl text-sm font-semibold disabled:opacity-60 shadow-md">{loading ? 'Saving...' : 'Add Vaccination'}</button>
          <Link to={`${prefix}/animals/vaccinations`} className="px-6 py-2.5 border border-surface-300 text-surface-600 rounded-xl text-sm font-medium hover:bg-surface-50">Cancel</Link>
        </div>
      </form>
    </div>
  );
};

export default AddVaccination;

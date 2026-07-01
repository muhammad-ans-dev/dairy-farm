/**
 * EditSalary - Edit existing salary record with employee display
 */
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import FormField from '../../components/ui/FormField';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import salaryService from '../../services/salaryService';
import { useRoutePrefix } from '../../hooks/useRoutePrefix';

const MONTHS = [
  { value: 'January', label: 'January' }, { value: 'February', label: 'February' },
  { value: 'March', label: 'March' }, { value: 'April', label: 'April' },
  { value: 'May', label: 'May' }, { value: 'June', label: 'June' },
  { value: 'July', label: 'July' }, { value: 'August', label: 'August' },
  { value: 'September', label: 'September' }, { value: 'October', label: 'October' },
  { value: 'November', label: 'November' }, { value: 'December', label: 'December' },
];

const toDateInput = (value) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString().split('T')[0];
};

const EditSalary = () => {
  const { register, handleSubmit, formState: { errors }, reset, watch } = useForm();
  const navigate = useNavigate();
  const prefix = useRoutePrefix();
  const { id } = useParams();
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [employeeName, setEmployeeName] = useState('');

  const watchedAmount = Number(watch('amount')) || 0;
  const watchedAdvance = Number(watch('advanceDeduction')) || 0;
  const watchedPaid = Number(watch('amountPaid')) || 0;
  const netPayable = Math.max(watchedAmount - watchedAdvance, 0);
  const balanceDue = Math.max(netPayable - watchedPaid, 0);

  useEffect(() => {
    const fetchSalary = async () => {
      try {
        const data = await salaryService.getById(id);
        setEmployeeName(data.employee?.name || data.employeeName || 'Unknown');
        reset({
          amount: data.amount,
          advanceDeduction: data.advanceDeduction ?? 0,
          amountPaid: data.amountPaid ?? (data.status === 'paid' ? data.netPayable ?? data.amount ?? 0 : 0),
          month: data.month,
          year: data.year,
          paymentDate: toDateInput(data.paymentDate),
        });
      } catch {
        toast.error('Failed to load salary record');
        navigate(`${prefix}/salary`);
      } finally {
        setFetching(false);
      }
    };
    fetchSalary();
  }, [id, reset, navigate, prefix]);

  const onSubmit = async (data) => {
    const amount = Number(data.amount) || 0;
    const advanceDeduction = Number(data.advanceDeduction) || 0;
    const amountPaid = Number(data.amountPaid) || 0;
    const payableAmount = Math.max(amount - advanceDeduction, 0);

    if (advanceDeduction > amount) {
      toast.error('Advance deduction cannot be greater than salary amount');
      return;
    }
    if (amountPaid > payableAmount) {
      toast.error('Paid amount cannot be greater than net payable salary');
      return;
    }

    setLoading(true);
    try {
      await salaryService.update(id, {
        ...data,
        amount,
        advanceDeduction,
        amountPaid,
        year: Number(data.year),
        paymentDate: data.paymentDate || undefined,
      });
      toast.success('Salary record updated!');
      navigate(`${prefix}/salary`);
    } catch (error) {
      toast.error(error?.response?.data?.message || 'Failed to update');
    } finally {
      setLoading(false);
    }
  };

  if (fetching) return <LoadingSpinner fullPage />;

  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-fade-in-up">
      <div>
        <h1 className="text-2xl font-bold text-surface-800">Edit Salary Record</h1>
        <p className="text-surface-500 text-sm">Update salary payment details</p>
      </div>
      <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-6">
        <div className="mb-5 p-4 bg-gradient-to-r from-primary-50 to-emerald-50 rounded-xl border border-primary-200/50">
          <p className="text-xs font-semibold text-surface-500 uppercase tracking-wider mb-1">Employee</p>
          <p className="text-lg font-bold text-surface-800">{employeeName}</p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Gross Salary (PKR)" name="amount" type="number" register={register} errors={errors} required />
            <FormField label="Advance Deduction (PKR)" name="advanceDeduction" type="number" register={register} errors={errors} />
            <FormField label="Paid Amount (PKR)" name="amountPaid" type="number" register={register} errors={errors} />
            <FormField label="Month" name="month" type="select" register={register} errors={errors} required options={MONTHS} />
            <FormField label="Year" name="year" type="number" register={register} errors={errors} required />
            <FormField label="Payment Date" name="paymentDate" type="date" register={register} errors={errors} />
          </div>
          <div className="rounded-xl border border-primary-100 bg-primary-50/60 p-4">
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-sm">
              <div>
                <p className="text-xs font-semibold text-surface-500 uppercase tracking-wider">Gross</p>
                <p className="font-bold text-surface-800 mt-1">{watchedAmount.toLocaleString('en-PK')}</p>
              </div>
              <div>
                <p className="text-xs font-semibold text-surface-500 uppercase tracking-wider">Advance</p>
                <p className="font-bold text-amber-700 mt-1">{watchedAdvance.toLocaleString('en-PK')}</p>
              </div>
              <div>
                <p className="text-xs font-semibold text-surface-500 uppercase tracking-wider">Net Payable</p>
                <p className="font-bold text-primary-700 mt-1">{netPayable.toLocaleString('en-PK')}</p>
              </div>
              <div>
                <p className="text-xs font-semibold text-surface-500 uppercase tracking-wider">Due</p>
                <p className="font-bold text-red-700 mt-1">{balanceDue.toLocaleString('en-PK')}</p>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3 pt-4 border-t border-surface-200">
            <button type="submit" disabled={loading} className="px-6 py-2.5 bg-primary-600 text-white rounded-xl text-sm font-semibold hover:bg-primary-700 disabled:opacity-60 transition-colors">
              {loading ? 'Updating...' : 'Update'}
            </button>
            <button type="button" onClick={() => navigate(`${prefix}/salary`)} className="px-6 py-2.5 border border-surface-300 text-surface-600 rounded-xl text-sm font-medium hover:bg-surface-50 transition-colors">
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditSalary;

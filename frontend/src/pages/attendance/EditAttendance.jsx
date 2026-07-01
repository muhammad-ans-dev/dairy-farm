/**
 * EditAttendance - Edit existing attendance record with employee display
 */
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import FormField from '../../components/ui/FormField';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import attendanceService from '../../services/attendanceService';
import { useRoutePrefix } from '../../hooks/useRoutePrefix';

const toTimeInput = (value) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toTimeString().slice(0, 5);
};

const EditAttendance = () => {
  const { register, handleSubmit, formState: { errors }, reset } = useForm();
  const navigate = useNavigate();
  const prefix = useRoutePrefix();
  const { id } = useParams();
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [employeeName, setEmployeeName] = useState('');

  useEffect(() => {
    const fetchRecord = async () => {
      try {
        const data = await attendanceService.getById(id);
        setEmployeeName(data.employee?.name || data.employeeName || 'Unknown');
        reset({
          date: data.date?.slice(0, 10),
          status: data.status,
          checkIn: toTimeInput(data.checkIn),
          checkOut: toTimeInput(data.checkOut),
        });
      } catch {
        toast.error('Failed to load attendance record');
        navigate(`${prefix}/attendance`);
      } finally {
        setFetching(false);
      }
    };
    fetchRecord();
  }, [id, reset, navigate, prefix]);

  const onSubmit = async (data) => {
    setLoading(true);
    try {
      await attendanceService.update(id, {
        ...data,
        checkIn: data.checkIn || null,
        checkOut: data.checkOut || null,
      });
      toast.success('Attendance updated!');
      navigate(`${prefix}/attendance`);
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
        <h1 className="text-2xl font-bold text-surface-800">Edit Attendance</h1>
        <p className="text-surface-500 text-sm">Update attendance record details</p>
      </div>
      <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-6">
        <div className="mb-5 p-4 bg-gradient-to-r from-primary-50 to-emerald-50 rounded-xl border border-primary-200/50">
          <p className="text-xs font-semibold text-surface-500 uppercase tracking-wider mb-1">Employee</p>
          <p className="text-lg font-bold text-surface-800">{employeeName}</p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Date" name="date" type="date" register={register} errors={errors} required />
            <FormField label="Status" name="status" type="select" register={register} errors={errors} required options={[{ value: 'present', label: 'Present' }, { value: 'absent', label: 'Absent' }, { value: 'leave', label: 'Leave' }]} />
            <FormField label="Check In" name="checkIn" type="time" register={register} errors={errors} />
            <FormField label="Check Out" name="checkOut" type="time" register={register} errors={errors} />
          </div>
          <div className="flex items-center gap-3 pt-4 border-t border-surface-200">
            <button type="submit" disabled={loading} className="px-6 py-2.5 bg-primary-600 text-white rounded-xl text-sm font-semibold hover:bg-primary-700 disabled:opacity-60 transition-colors">
              {loading ? 'Updating...' : 'Update'}
            </button>
            <button type="button" onClick={() => navigate(`${prefix}/attendance`)} className="px-6 py-2.5 border border-surface-300 text-surface-600 rounded-xl text-sm font-medium hover:bg-surface-50 transition-colors">
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditAttendance;

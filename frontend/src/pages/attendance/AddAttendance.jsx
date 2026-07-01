/**
 * AddAttendance - Selects from Employees with name and branch handled by backend
 */
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import FormField from '../../components/ui/FormField';
import attendanceService from '../../services/attendanceService';
import employeeService from '../../services/employeeService';
import { useRoutePrefix } from '../../hooks/useRoutePrefix';

const AddAttendance = () => {
  const { register, handleSubmit, formState: { errors }, setValue, watch } = useForm({
    defaultValues: {
      status: 'present',
      date: new Date().toISOString().split('T')[0],
      employeeName: '',
      checkIn: '',
      checkOut: '',
    },
  });
  const navigate = useNavigate();
  const prefix = useRoutePrefix();
  const [loading, setLoading] = useState(false);
  const [employees, setEmployees] = useState([]);
  const [fetchingEmps, setFetchingEmps] = useState(true);

  const selectedEmployee = watch('employee');

  useEffect(() => {
    const fetchEmployees = async () => {
      try {
        const emps = await employeeService.getAll();
        setEmployees(emps.filter((e) => e.status === 'active'));
      } catch (err) {
        toast.error(err?.response?.data?.message || 'Failed to load employees');
      } finally {
        setFetchingEmps(false);
      }
    };
    fetchEmployees();
  }, []);

  useEffect(() => {
    if (selectedEmployee) {
      const found = employees.find((e) => e._id === selectedEmployee);
      if (found) setValue('employeeName', found.name);
    }
  }, [selectedEmployee, employees, setValue]);

  const onSubmit = async (data) => {
    if (!data.employee) {
      toast.error('Please select an employee');
      return;
    }

    setLoading(true);
    try {
      await attendanceService.create({
        employee: data.employee,
        employeeName: data.employeeName,
        date: data.date,
        status: data.status,
        checkIn: data.checkIn || undefined,
        checkOut: data.checkOut || undefined,
      });
      toast.success('Attendance marked successfully!');
      navigate(`${prefix}/attendance`);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to mark attendance');
    } finally {
      setLoading(false);
    }
  };

  const employeeOptions = employees.map((e) => ({
    value: e._id,
    label: `${e.name} - ${e.position?.replace('_', ' ')}`,
  }));

  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-fade-in-up">
      <div>
        <h1 className="text-2xl font-bold text-surface-800">Mark Attendance</h1>
        <p className="text-surface-500 text-sm">Record daily employee attendance</p>
      </div>
      <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-6">
        {fetchingEmps ? (
          <div className="flex items-center justify-center py-12">
            <div className="w-8 h-8 border-3 border-primary-200 border-t-primary-600 rounded-full animate-spin"></div>
            <span className="ml-3 text-surface-500 text-sm">Loading employees...</span>
          </div>
        ) : employees.length === 0 ? (
          <div className="text-center py-12">
            <h3 className="text-lg font-bold text-surface-700 mb-2">No Employees Found</h3>
            <p className="text-surface-400 text-sm mb-4">Add employees before marking attendance.</p>
            <Link to={`${prefix}/employees/add`} className="inline-block px-6 py-2.5 bg-gradient-to-r from-primary-600 to-emerald-600 text-white rounded-xl font-semibold hover:shadow-lg transition-all">
              + Add First Employee
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField label="Employee" name="employee" type="select" register={register} errors={errors} required placeholder="Select Employee" options={employeeOptions} />
              <FormField label="Employee Name" name="employeeName" register={register} errors={errors} required readOnly />
              <FormField label="Date" name="date" type="date" register={register} errors={errors} required />
              <FormField label="Status" name="status" type="select" register={register} errors={errors} required options={[{ value: 'present', label: 'Present' }, { value: 'absent', label: 'Absent' }, { value: 'leave', label: 'Leave' }]} />
              <FormField label="Check In" name="checkIn" type="time" register={register} errors={errors} />
              <FormField label="Check Out" name="checkOut" type="time" register={register} errors={errors} />
            </div>
            <div className="flex items-center gap-3 pt-4 border-t border-surface-200">
              <button type="submit" disabled={loading} className="px-6 py-2.5 bg-primary-600 text-white rounded-xl text-sm font-semibold hover:bg-primary-700 disabled:opacity-60 transition-colors">{loading ? 'Saving...' : 'Mark Attendance'}</button>
              <button type="button" onClick={() => navigate(`${prefix}/attendance`)} className="px-6 py-2.5 border border-surface-300 text-surface-600 rounded-xl text-sm font-medium hover:bg-surface-50 transition-colors">Cancel</button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default AddAttendance;

/**
 * AddSalary - Selects from Employees with name, branch, and default salary sync
 */
import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import FormField from '../../components/ui/FormField';
import salaryService from '../../services/salaryService';
import employeeService from '../../services/employeeService';
import { useRoutePrefix } from '../../hooks/useRoutePrefix';

const MONTHS = [
  { value: 'January', label: 'January' }, { value: 'February', label: 'February' },
  { value: 'March', label: 'March' }, { value: 'April', label: 'April' },
  { value: 'May', label: 'May' }, { value: 'June', label: 'June' },
  { value: 'July', label: 'July' }, { value: 'August', label: 'August' },
  { value: 'September', label: 'September' }, { value: 'October', label: 'October' },
  { value: 'November', label: 'November' }, { value: 'December', label: 'December' },
];

const AddSalary = () => {
  const { register, handleSubmit, formState: { errors }, setValue, watch } = useForm({
    defaultValues: {
      year: new Date().getFullYear(),
      status: 'unpaid',
      employeeName: '',
      paymentDate: '',
      advanceDeduction: 0,
      amountPaid: 0,
    },
  });
  const navigate = useNavigate();
  const prefix = useRoutePrefix();
  const [loading, setLoading] = useState(false);
  const [employees, setEmployees] = useState([]);
  const [fetchingEmps, setFetchingEmps] = useState(true);
  const [openAdvances, setOpenAdvances] = useState([]);
  const [fetchingAdvances, setFetchingAdvances] = useState(false);

  const selectedEmployee = watch('employee');
  const watchedAmount = Number(watch('amount')) || 0;
  const watchedAdvance = Number(watch('advanceDeduction')) || 0;
  const watchedPaid = Number(watch('amountPaid')) || 0;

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
      if (found) {
        setValue('employeeName', found.name);
        setValue('amount', Number(found.salary) || 0);
        setValue('advanceDeduction', 0);
        setValue('amountPaid', 0);
      }
      setFetchingAdvances(true);
      salaryService.getAdvances({ employee: selectedEmployee, status: 'open' })
        .then(setOpenAdvances)
        .catch(() => setOpenAdvances([]))
        .finally(() => setFetchingAdvances(false));
    } else {
      setOpenAdvances([]);
    }
  }, [selectedEmployee, employees, setValue]);

  const openAdvanceTotal = useMemo(() => (
    openAdvances.reduce((sum, advance) => sum + (Number(advance.remainingAmount) || 0), 0)
  ), [openAdvances]);

  const netPayable = Math.max(watchedAmount - watchedAdvance, 0);
  const balanceDue = Math.max(netPayable - watchedPaid, 0);

  const onSubmit = async (data) => {
    if (!data.employee) {
      toast.error('Please select an employee');
      return;
    }
    const advanceDeduction = Number(data.advanceDeduction) || 0;
    const amountPaid = Number(data.amountPaid) || 0;
    const grossAmount = Number(data.amount) || 0;
    const payableAmount = Math.max(grossAmount - advanceDeduction, 0);

    if (advanceDeduction > grossAmount) {
      toast.error('Advance deduction cannot be greater than salary amount');
      return;
    }
    if (advanceDeduction > openAdvanceTotal) {
      toast.error('Advance deduction cannot be greater than open advance balance');
      return;
    }
    if (amountPaid > payableAmount) {
      toast.error('Paid amount cannot be greater than net payable salary');
      return;
    }

    setLoading(true);
    try {
      await salaryService.create({
        employee: data.employee,
        employeeName: data.employeeName,
        amount: grossAmount,
        advanceDeduction,
        amountPaid,
        month: data.month,
        year: Number(data.year),
        paymentDate: data.paymentDate || undefined,
      });
      toast.success('Salary record added successfully!');
      navigate(`${prefix}/salary`);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to add salary record');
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
        <h1 className="text-2xl font-bold text-surface-800">Add Salary Record</h1>
        <p className="text-surface-500 text-sm">Record employee salary payment</p>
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
            <p className="text-surface-400 text-sm mb-4">Add employees before creating salary records.</p>
            <Link to={`${prefix}/employees/add`} className="inline-block px-6 py-2.5 bg-gradient-to-r from-primary-600 to-emerald-600 text-white rounded-xl font-semibold hover:shadow-lg transition-all">
              + Add First Employee
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField label="Employee" name="employee" type="select" register={register} errors={errors} required placeholder="Select Employee" options={employeeOptions} />
              <FormField label="Employee Name" name="employeeName" register={register} errors={errors} required readOnly />
              <FormField label="Gross Salary (PKR)" name="amount" type="number" register={register} errors={errors} required placeholder="e.g. 50000" />
              <FormField label="Month" name="month" type="select" register={register} errors={errors} required placeholder="Select Month" options={MONTHS} />
              <FormField label="Year" name="year" type="number" register={register} errors={errors} required placeholder="2026" />
              <FormField label="Advance Deduction (PKR)" name="advanceDeduction" type="number" register={register} errors={errors} placeholder="0" />
              <FormField label="Paid Amount (PKR)" name="amountPaid" type="number" register={register} errors={errors} placeholder="0" />
              <FormField label="Payment Date" name="paymentDate" type="date" register={register} errors={errors} />
            </div>
            <div className="rounded-xl border border-primary-100 bg-primary-50/60 p-4">
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-sm">
                <div>
                  <p className="text-xs font-semibold text-surface-500 uppercase tracking-wider">Open Advance</p>
                  <p className="font-bold text-amber-700 mt-1">
                    {fetchingAdvances ? 'Checking...' : openAdvanceTotal.toLocaleString('en-PK')}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-surface-500 uppercase tracking-wider">Net Payable</p>
                  <p className="font-bold text-primary-700 mt-1">{netPayable.toLocaleString('en-PK')}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-surface-500 uppercase tracking-wider">Paid</p>
                  <p className="font-bold text-emerald-700 mt-1">{watchedPaid.toLocaleString('en-PK')}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-surface-500 uppercase tracking-wider">Due</p>
                  <p className="font-bold text-red-700 mt-1">{balanceDue.toLocaleString('en-PK')}</p>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-3 pt-4 border-t border-surface-200">
              <button type="submit" disabled={loading} className="px-6 py-2.5 bg-primary-600 text-white rounded-xl text-sm font-semibold hover:bg-primary-700 disabled:opacity-60 transition-colors">{loading ? 'Saving...' : 'Add Record'}</button>
              <button type="button" onClick={() => navigate(`${prefix}/salary`)} className="px-6 py-2.5 border border-surface-300 text-surface-600 rounded-xl text-sm font-medium hover:bg-surface-50 transition-colors">Cancel</button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default AddSalary;

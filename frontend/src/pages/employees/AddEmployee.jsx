/**
 * AddEmployee - Form to add a new employee to the system
 */
import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import FormField from '../../components/ui/FormField';
import employeeService from '../../services/employeeService';
import branchService from '../../services/branchService';
import { useRoutePrefix } from '../../hooks/useRoutePrefix';
import { useAuth } from '../../hooks/useAuth';

const POSITIONS = [
  { value: 'farm_worker', label: 'Farm Worker' },
  { value: 'milker', label: 'Milker' },
  { value: 'veterinarian', label: 'Veterinarian' },
  { value: 'driver', label: 'Driver' },
  { value: 'manager', label: 'Manager' },
  { value: 'accountant', label: 'Accountant' },
  { value: 'security', label: 'Security Guard' },
  { value: 'cleaner', label: 'Cleaner' },
  { value: 'other', label: 'Other' },
];

const DEPARTMENTS = [
  { value: 'dairy', label: 'Dairy' },
  { value: 'livestock', label: 'Livestock' },
  { value: 'delivery', label: 'Delivery' },
  { value: 'admin', label: 'Administration' },
  { value: 'maintenance', label: 'Maintenance' },
  { value: 'other', label: 'Other' },
];

const AddEmployee = () => {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    defaultValues: {
      status: 'active',
      position: 'farm_worker',
      department: 'dairy',
      joiningDate: new Date().toISOString().split('T')[0],
    },
  });
  const navigate = useNavigate();
  const prefix = useRoutePrefix();
  const { adminUser } = useAuth();
  const isOwner = adminUser?.role === 'owner';
  const [loading, setLoading] = useState(false);
  const [branches, setBranches] = useState([]);

  useEffect(() => {
    const fetchBranches = async () => {
      try {
        setBranches(await branchService.getAll());
      } catch {
        setBranches([]);
      }
    };
    fetchBranches();
  }, []);

  const branchOptions = useMemo(
    () => branches
      .filter((branch) => branch.isActive !== false)
      .map((branch) => ({ value: branch._id, label: branch.name })),
    [branches]
  );

  const assignedBranchName = branches[0]?.name || adminUser?.branch?.name || 'Assigned branch';

  const onSubmit = async (data) => {
    setLoading(true);
    try {
      const payload = {
        ...data,
        salary: Number(data.salary) || 0,
      };

      if (!isOwner) delete payload.branch;

      await employeeService.create(payload);
      toast.success('Employee added successfully!');
      navigate(`${prefix}/employees`);
    } catch (err) {
      const msg = err?.response?.data?.message || 'Failed to add employee';
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-fade-in-up">
      <div>
        <h1 className="text-2xl font-bold text-surface-800">Add Employee</h1>
        <p className="text-surface-500 text-sm">Register a new employee to the farm</p>
      </div>
      <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-6">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="pb-3 border-b border-surface-200">
            <h3 className="text-sm font-bold text-surface-700 flex items-center gap-2">Personal Information</h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Full Name" name="name" register={register} errors={errors} required placeholder="e.g. Muhammad Ali" />
            <FormField label="Phone Number" name="phone" register={register} errors={errors} placeholder="+92 300 1234567" />
            <FormField label="CNIC Number (Optional)" name="cnic" register={register} errors={errors} placeholder="12345-1234567-1" />
            <FormField label="Address (Optional)" name="address" register={register} errors={errors} placeholder="City, Area" />
          </div>

          <div className="pt-3 pb-3 border-b border-surface-200">
            <h3 className="text-sm font-bold text-surface-700 flex items-center gap-2">Job Details</h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Position" name="position" type="select" register={register} errors={errors} required options={POSITIONS} />
            <FormField label="Department" name="department" type="select" register={register} errors={errors} required options={DEPARTMENTS} />
            {isOwner ? (
              <FormField label="Branch" name="branch" type="select" register={register} errors={errors} required placeholder="Select Branch" options={branchOptions} />
            ) : (
              <div>
                <label className="block text-sm font-medium text-surface-700 mb-1.5">Branch</label>
                <input
                  value={assignedBranchName}
                  readOnly
                  className="w-full px-4 py-2.5 rounded-xl border border-surface-300 bg-surface-50 text-surface-600 outline-none"
                />
              </div>
            )}
            <FormField label="Monthly Salary (PKR)" name="salary" type="number" register={register} errors={errors} placeholder="e.g. 25000" />
            <FormField label="Joining Date" name="joiningDate" type="date" register={register} errors={errors} required />
            <FormField label="Emergency Contact (Optional)" name="emergencyContact" register={register} errors={errors} placeholder="Emergency phone" />
            <FormField label="Status" name="status" type="select" register={register} errors={errors} required options={[{ value: 'active', label: 'Active' }, { value: 'inactive', label: 'Inactive' }]} />
          </div>

          <div className="flex items-center gap-3 pt-4 border-t border-surface-200">
            <button type="submit" disabled={loading} className="px-6 py-2.5 bg-primary-600 text-white rounded-xl text-sm font-semibold hover:bg-primary-700 disabled:opacity-60 transition-colors">
              {loading ? 'Saving...' : 'Add Employee'}
            </button>
            <button type="button" onClick={() => navigate(`${prefix}/employees`)} className="px-6 py-2.5 border border-surface-300 text-surface-600 rounded-xl text-sm font-medium hover:bg-surface-50 transition-colors">
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddEmployee;

import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import FormField from '../../components/ui/FormField';
import branchService from '../../services/branchService';
import userService from '../../services/userService';
import { useRoutePrefix } from '../../hooks/useRoutePrefix';

const AddBranch = () => {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ defaultValues: { isActive: 'true' } });
  const navigate = useNavigate();
  const prefix = useRoutePrefix();
  const [loading, setLoading] = useState(false);
  const [users, setUsers] = useState([]);

  useEffect(() => {
    const fetchManagers = async () => {
      try {
        setUsers(await userService.getAll());
      } catch {
        setUsers([]);
      }
    };

    fetchManagers();
  }, []);

  const managerOptions = useMemo(
    () => users
      .filter((user) => user.role === 'manager' && user.status !== 'inactive' && !user.branch)
      .map((user) => ({ value: user._id, label: user.name })),
    [users]
  );

  const onSubmit = async (data) => {
    setLoading(true);
    try {
      await branchService.create({
        ...data,
        manager: data.manager || null,
        isActive: data.isActive === 'true',
      });
      toast.success('Branch added!');
      navigate(`${prefix}/branches`);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to add branch');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-fade-in-up">
      <div><h1 className="text-2xl font-bold text-surface-800">Add Branch</h1><p className="text-surface-500 text-sm">Create a new farm branch</p></div>
      <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-6">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Branch Name" name="name" register={register} errors={errors} required placeholder="e.g. Main Farm" />
            <FormField label="Location" name="location" register={register} errors={errors} required placeholder="e.g. City Center" />
            <FormField label="Contact Number" name="contactNumber" register={register} errors={errors} placeholder="e.g. 03001234567" />
            <FormField
              label="Branch Manager"
              name="manager"
              type="select"
              register={register}
              errors={errors}
              placeholder="Select manager"
              options={managerOptions}
            />
            <FormField
              label="Status"
              name="isActive"
              type="select"
              register={register}
              errors={errors}
              required
              options={[
                { value: 'true', label: 'Active' },
                { value: 'false', label: 'Inactive' },
              ]}
            />
          </div>
          <div className="flex items-center gap-3 pt-4 border-t border-surface-200">
            <button type="submit" disabled={loading} className="px-6 py-2.5 bg-primary-600 text-white rounded-xl text-sm font-semibold hover:bg-primary-700 disabled:opacity-60">{loading ? 'Saving...' : 'Add Branch'}</button>
            <button type="button" onClick={() => navigate(`${prefix}/branches`)} className="px-6 py-2.5 border border-surface-300 text-surface-600 rounded-xl text-sm font-medium hover:bg-surface-50">Cancel</button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddBranch;

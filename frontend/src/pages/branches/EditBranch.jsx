import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import FormField from '../../components/ui/FormField';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import branchService from '../../services/branchService';
import userService from '../../services/userService';
import { useRoutePrefix } from '../../hooks/useRoutePrefix';

const EditBranch = () => {
  const { register, handleSubmit, formState: { errors }, reset } = useForm();
  const navigate = useNavigate();
  const prefix = useRoutePrefix();
  const { id } = useParams();
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [users, setUsers] = useState([]);
  const [currentManagerId, setCurrentManagerId] = useState('');

  useEffect(() => {
    const fetch = async () => {
      try {
        const [branch, userList] = await Promise.all([
          branchService.getById(id),
          userService.getAll().catch(() => []),
        ]);

        const managerId = branch.manager?._id || branch.manager || '';
        setCurrentManagerId(managerId);
        setUsers(userList);
        reset({
          name: branch.name || '',
          location: branch.location || '',
          contactNumber: branch.contactNumber || '',
          manager: managerId,
          isActive: String(branch.isActive !== false),
        });
      } catch {
        toast.error('Failed to load branch');
        navigate(`${prefix}/branches`);
      } finally {
        setFetching(false);
      }
    };
    fetch();
  }, [id, reset, navigate, prefix]);

  const managerOptions = useMemo(
    () => users
      .filter((user) => {
        const userBranchId = user.branch?._id || user.branch || '';
        return user.role === 'manager'
          && user.status !== 'inactive'
          && (!userBranchId || userBranchId === id || user._id === currentManagerId);
      })
      .map((user) => ({ value: user._id, label: user.name })),
    [users, id, currentManagerId]
  );

  const onSubmit = async (data) => {
    setLoading(true);
    try {
      await branchService.update(id, {
        ...data,
        manager: data.manager || null,
        isActive: data.isActive === 'true',
      });
      toast.success('Branch updated!');
      navigate(`${prefix}/branches`);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update branch');
    } finally {
      setLoading(false);
    }
  };

  if (fetching) return <LoadingSpinner fullPage />;

  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-fade-in-up">
      <div><h1 className="text-2xl font-bold text-surface-800">Edit Branch</h1></div>
      <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-6">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Branch Name" name="name" register={register} errors={errors} required />
            <FormField label="Location" name="location" register={register} errors={errors} required />
            <FormField label="Contact Number" name="contactNumber" register={register} errors={errors} />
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
            <button type="submit" disabled={loading} className="px-6 py-2.5 bg-primary-600 text-white rounded-xl text-sm font-semibold hover:bg-primary-700 disabled:opacity-60">{loading ? 'Updating...' : 'Update'}</button>
            <button type="button" onClick={() => navigate(`${prefix}/branches`)} className="px-6 py-2.5 border border-surface-300 text-surface-600 rounded-xl text-sm font-medium hover:bg-surface-50">Cancel</button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditBranch;

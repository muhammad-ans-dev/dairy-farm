/**
 * AddUser - Form to add a new user
 */
import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import FormField from '../../components/ui/FormField';
import userService from '../../services/userService';
import branchService from '../../services/branchService';
import { useRoutePrefix } from '../../hooks/useRoutePrefix';

const AddUser = () => {
    const { register, handleSubmit, watch, formState: { errors } } = useForm();
    const navigate = useNavigate();
    const prefix = useRoutePrefix();
    const [loading, setLoading] = useState(false);
    const [branches, setBranches] = useState([]);
    const selectedRole = watch('role');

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
            .map((branch) => ({ value: branch._id, label: `${branch.name}${branch.location ? ` - ${branch.location}` : ''}` })),
        [branches]
    );

    const onSubmit = async (data) => {
        setLoading(true);
        try {
            await userService.create({
                ...data,
                branch: data.role === 'manager' ? data.branch || undefined : undefined,
            });
            toast.success('User added!');
            navigate(`${prefix}/users`);
        }
        catch (error) { toast.error(error.response?.data?.message || 'Failed to add user'); }
        finally { setLoading(false); }
    };

    return (
        <div className="max-w-2xl mx-auto space-y-6 animate-fade-in-up">
            <div><h1 className="text-2xl font-bold text-surface-800">Add User</h1><p className="text-surface-500 text-sm">Create a new system user</p></div>
            <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-6">
                <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <FormField label="Full Name" name="name" register={register} errors={errors} required placeholder="User's name" />
                        <FormField label="Email" name="email" type="email" register={register} errors={errors} required placeholder="user@dairy.com" />
                        <FormField label="Password" name="password" type="password" register={register} errors={errors} required placeholder="Password" />
                        <FormField label="Role" name="role" type="select" register={register} errors={errors} required options={[{ value: 'owner', label: 'Owner' }, { value: 'manager', label: 'Manager' }, { value: 'customer', label: 'Customer' }]} />
                        {selectedRole === 'manager' && (
                            <FormField
                                label="Branch"
                                name="branch"
                                type="select"
                                register={register}
                                errors={errors}
                                required
                                placeholder="Select branch"
                                options={branchOptions}
                            />
                        )}
                    </div>
                    <div className="flex items-center gap-3 pt-4 border-t border-surface-200">
                        <button type="submit" disabled={loading} className="px-6 py-2.5 bg-primary-600 text-white rounded-xl text-sm font-semibold hover:bg-primary-700 disabled:opacity-60">{loading ? 'Creating...' : 'Add User'}</button>
                        <button type="button" onClick={() => navigate(`${prefix}/users`)} className="px-6 py-2.5 border border-surface-300 text-surface-600 rounded-xl text-sm font-medium hover:bg-surface-50">Cancel</button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default AddUser;

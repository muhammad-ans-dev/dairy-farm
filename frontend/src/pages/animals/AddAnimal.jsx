/**
 * AddAnimal — Form to add a new animal with validation
 */
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import FormField from '../../components/ui/FormField';
import animalService from '../../services/animalService';
import branchService from '../../services/branchService';
import { useRoutePrefix } from '../../hooks/useRoutePrefix';
import { useAuth } from '../../hooks/useAuth';

const AddAnimal = () => {
    const { register, handleSubmit, formState: { errors }, setValue } = useForm({
        defaultValues: {
            gender: 'Female',
            healthStatus: 'healthy',
        },
    });
    const navigate = useNavigate();
    const prefix = useRoutePrefix();
    const { adminUser } = useAuth();
    const [loading, setLoading] = useState(false);
    const [branches, setBranches] = useState([]);
    const [branchesLoading, setBranchesLoading] = useState(false);
    const isOwner = adminUser?.role === 'owner';

    useEffect(() => {
        if (!isOwner) return;

        let isMounted = true;
        setBranchesLoading(true);
        branchService.getAll()
            .then((rows) => {
                if (!isMounted) return;
                const activeBranches = rows.filter((branch) => branch.isActive !== false);
                setBranches(activeBranches);
                if (activeBranches.length === 1) {
                    setValue('branch', activeBranches[0]._id);
                }
            })
            .catch(() => {
                if (isMounted) toast.error('Could not load active branches');
            })
            .finally(() => {
                if (isMounted) setBranchesLoading(false);
            });

        return () => {
            isMounted = false;
        };
    }, [isOwner, setValue]);

    const onSubmit = async (data) => {
        setLoading(true);
        try {
            await animalService.create(data);
            toast.success('Animal added successfully!');
            navigate(`${prefix}/animals`);
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed to add animal');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="max-w-2xl mx-auto space-y-6 animate-fade-in-up">
            <div>
                <h1 className="text-2xl font-bold text-surface-800">Add New Animal</h1>
                <p className="text-surface-500 text-sm mt-1">Register a new animal to the farm</p>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-6">
                <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <FormField label="Tag / ID" name="tag" register={register} errors={errors} required placeholder="e.g. COW-006" />
                        <FormField label="Name" name="name" register={register} errors={errors} required placeholder="e.g. Luna" />
                        <FormField label="Breed" name="breed" register={register} errors={errors} required placeholder="e.g. Holstein" />
                        <FormField label="Age (years)" name="age" type="number" register={register} errors={errors} required placeholder="3" />
                        <FormField
                            label="Gender"
                            name="gender"
                            type="select"
                            register={register}
                            errors={errors}
                            required
                            options={[
                                { value: 'Female', label: 'Female' },
                                { value: 'Male', label: 'Male' },
                            ]}
                        />
                        <FormField
                            label="Health Status"
                            name="healthStatus"
                            type="select"
                            register={register}
                            errors={errors}
                            required
                            options={[
                                { value: 'healthy', label: 'Healthy' },
                                { value: 'sick', label: 'Sick' },
                                { value: 'recovering', label: 'Recovering' },
                                { value: 'critical', label: 'Critical' },
                            ]}
                        />
                        <FormField label="Weight (kg)" name="weight" type="number" register={register} errors={errors} placeholder="500" />
                        {isOwner && (
                            <FormField
                                label="Branch"
                                name="branch"
                                type="select"
                                register={register}
                                errors={errors}
                                required
                                disabled={branchesLoading || branches.length === 0}
                                placeholder={branchesLoading ? 'Loading branches...' : 'Select Branch'}
                                options={branches.map((branch) => ({
                                    value: branch._id,
                                    label: `${branch.name}${branch.location ? ` — ${branch.location}` : ''}`,
                                }))}
                            />
                        )}
                    </div>

                    <div className="flex items-center gap-3 pt-4 border-t border-surface-200">
                        <button
                            type="submit"
                            disabled={loading}
                            className="px-6 py-2.5 bg-primary-600 text-white rounded-xl text-sm font-semibold hover:bg-primary-700 transition-colors disabled:opacity-60"
                        >
                            {loading ? 'Saving...' : 'Add Animal'}
                        </button>
                        <button
                            type="button"
                            onClick={() => navigate(`${prefix}/animals`)}
                            className="px-6 py-2.5 border border-surface-300 text-surface-600 rounded-xl text-sm font-medium hover:bg-surface-50 transition-colors"
                        >
                            Cancel
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default AddAnimal;

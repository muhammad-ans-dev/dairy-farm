/**
 * EditAnimal — Edit existing animal (loads data by ID)
 */
import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import FormField from '../../components/ui/FormField';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import animalService from '../../services/animalService';
import branchService from '../../services/branchService';
import { useRoutePrefix } from '../../hooks/useRoutePrefix';
import { useAuth } from '../../hooks/useAuth';

const EditAnimal = () => {
    const { id } = useParams();
    const { register, handleSubmit, formState: { errors }, reset } = useForm();
    const navigate = useNavigate();
    const prefix = useRoutePrefix();
    const { adminUser } = useAuth();
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [currentStatus, setCurrentStatus] = useState('active');
    const [branches, setBranches] = useState([]);
    const isOwner = adminUser?.role === 'owner';

    useEffect(() => {
        const fetch = async () => {
            try {
                const [animal, branchRows] = await Promise.all([
                    animalService.getById(id),
                    isOwner ? branchService.getAll() : Promise.resolve([]),
                ]);
                if (animal) {
                    setCurrentStatus(animal.status || 'active');
                    reset({
                        ...animal,
                        branch: animal.branch?._id || animal.branch || '',
                    });
                }
                setBranches(branchRows.filter((branch) => branch.isActive !== false));
            } catch {
                toast.error('Animal not found');
                navigate(`${prefix}/animals`);
            } finally {
                setLoading(false);
            }
        };
        fetch();
    }, [id, reset, navigate, prefix, isOwner]);

    const onSubmit = async (data) => {
        setSaving(true);
        // We delete milkProduction from payload just in case to be perfectly clean
        const payload = { ...data };
        delete payload.milkProduction;
        if (currentStatus === 'sold') payload.status = 'sold';
        try {
            await animalService.update(id, payload);
            toast.success('Animal updated successfully!');
            navigate(`${prefix}/animals`);
        } catch {
            toast.error('Failed to update animal');
        } finally {
            setSaving(false);
        }
    };

    if (loading) return <LoadingSpinner fullPage />;

    const statusOptions = currentStatus === 'sold'
        ? [{ value: 'sold', label: 'Sold' }]
        : [{ value: 'active', label: 'Active' }, { value: 'deceased', label: 'Deceased' }];

    return (
        <div className="max-w-2xl mx-auto space-y-6 animate-fade-in-up">
            <div>
                <h1 className="text-2xl font-bold text-surface-800">Edit Animal</h1>
                <p className="text-surface-500 text-sm mt-1">Update animal information</p>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-6">
                <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <FormField label="Tag / ID" name="tag" register={register} errors={errors} required />
                        <FormField label="Name" name="name" register={register} errors={errors} required />
                        <FormField label="Breed" name="breed" register={register} errors={errors} required />
                        <FormField label="Age (years)" name="age" type="number" register={register} errors={errors} required />
                        <FormField label="Gender" name="gender" type="select" register={register} errors={errors} required options={[{ value: 'Female', label: 'Female' }, { value: 'Male', label: 'Male' }]} />
                        <FormField label="Health Status" name="healthStatus" type="select" register={register} errors={errors} required options={[{ value: 'healthy', label: 'Healthy' }, { value: 'sick', label: 'Sick' }, { value: 'recovering', label: 'Recovering' }, { value: 'critical', label: 'Critical' }]} />
                        <FormField label="Status" name="status" type="select" register={register} errors={errors} required options={statusOptions} />
                        <FormField label="Weight (kg)" name="weight" type="number" register={register} errors={errors} />
                        {isOwner && (
                            <FormField
                                label="Branch"
                                name="branch"
                                type="select"
                                register={register}
                                errors={errors}
                                required
                                placeholder="Select Branch"
                                options={branches.map((branch) => ({
                                    value: branch._id,
                                    label: `${branch.name}${branch.location ? ` — ${branch.location}` : ''}`,
                                }))}
                            />
                        )}
                    </div>
                    <div className="flex items-center gap-3 pt-4 border-t border-surface-200">
                        <button type="submit" disabled={saving} className="px-6 py-2.5 bg-primary-600 text-white rounded-xl text-sm font-semibold hover:bg-primary-700 disabled:opacity-60 transition-all shadow-md">{saving ? 'Saving...' : 'Update Animal'}</button>
                        <button type="button" onClick={() => navigate(`${prefix}/animals`)} className="px-6 py-2.5 border border-surface-300 text-surface-600 rounded-xl text-sm font-medium hover:bg-surface-50 transition-all">Cancel</button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default EditAnimal;

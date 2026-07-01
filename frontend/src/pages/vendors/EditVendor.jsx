/**
 * EditVendor — Edit existing vendor
 */
import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import FormField from '../../components/ui/FormField';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import vendorService from '../../services/vendorService';
import { useRoutePrefix } from '../../hooks/useRoutePrefix';

const EditVendor = () => {
    const { id } = useParams();
    const { register, handleSubmit, formState: { errors }, reset } = useForm();
    const navigate = useNavigate();
    const prefix = useRoutePrefix();
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        const fetch = async () => {
            try {
                const v = await vendorService.getById(id);
                if (v) reset({ ...v, products: Array.isArray(v.products) ? v.products.join(', ') : v.products });
            }
            catch { toast.error('Vendor not found'); navigate(`${prefix}/vendors`); }
            finally { setLoading(false); }
        };
        fetch();
    }, [id, reset, navigate, prefix]);

    const onSubmit = async (data) => {
        setSaving(true);
        try { await vendorService.update(id, data); toast.success('Vendor updated!'); navigate(`${prefix}/vendors`); }
        catch { toast.error('Failed to update'); }
        finally { setSaving(false); }
    };

    if (loading) return <LoadingSpinner fullPage />;

    return (
        <div className="max-w-2xl mx-auto space-y-6 animate-fade-in-up">
            <div><h1 className="text-2xl font-bold text-surface-800">Edit Vendor</h1></div>
            <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-6">
                <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <FormField label="Vendor Name" name="name" register={register} errors={errors} required />
                        <FormField label="Category" name="category" type="select" register={register} errors={errors} required options={[{ value: 'feed', label: 'Feed' }, { value: 'medicine', label: 'Medicine' }, { value: 'equipment', label: 'Equipment' }, { value: 'animals', label: 'Animals' }, { value: 'supplies', label: 'Supplies' }, { value: 'other', label: 'Other' }]} />
                        <FormField label="Status" name="status" type="select" register={register} errors={errors} options={[{ value: 'active', label: 'Active' }, { value: 'inactive', label: 'Inactive' }]} />
                        <FormField label="Contact Person" name="contactPerson" register={register} errors={errors} />
                        <FormField label="Contact Number" name="contact" register={register} errors={errors} required />
                        <FormField label="Email (Optional)" name="email" type="email" register={register} errors={errors} />
                        <FormField label="Address" name="address" register={register} errors={errors} className="sm:col-span-2" />
                        <FormField label="Products Supplied" name="products" register={register} errors={errors} placeholder="Comma-separated list" className="sm:col-span-2" />
                        <FormField label="Payment Terms" name="paymentTerms" register={register} errors={errors} className="sm:col-span-2" />
                        <FormField label="Notes" name="notes" type="textarea" rows={2} register={register} errors={errors} className="sm:col-span-2" />
                    </div>
                    <div className="flex items-center gap-3 pt-4 border-t border-surface-200">
                        <button type="submit" disabled={saving} className="px-6 py-2.5 bg-primary-600 text-white rounded-xl text-sm font-semibold hover:bg-primary-700 disabled:opacity-60">{saving ? 'Saving...' : 'Update Vendor'}</button>
                        <button type="button" onClick={() => navigate(`${prefix}/vendors`)} className="px-6 py-2.5 border border-surface-300 text-surface-600 rounded-xl text-sm font-medium hover:bg-surface-50">Cancel</button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default EditVendor;

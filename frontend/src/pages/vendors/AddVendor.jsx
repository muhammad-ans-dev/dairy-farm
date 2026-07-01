/**
 * AddVendor — Form to add a new vendor/supplier
 */
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import FormField from '../../components/ui/FormField';
import vendorService from '../../services/vendorService';
import { useRoutePrefix } from '../../hooks/useRoutePrefix';

const AddVendor = () => {
    const { register, handleSubmit, formState: { errors } } = useForm();
    const navigate = useNavigate();
    const prefix = useRoutePrefix();
    const [loading, setLoading] = useState(false);

    const onSubmit = async (data) => {
        setLoading(true);
        try { await vendorService.create(data); toast.success('Vendor added!'); navigate(`${prefix}/vendors`); }
        catch { toast.error('Failed to add vendor'); }
        finally { setLoading(false); }
    };

    return (
        <div className="max-w-2xl mx-auto space-y-6 animate-fade-in-up">
            <div><h1 className="text-2xl font-bold text-surface-800">Add Vendor</h1><p className="text-surface-500 text-sm">Register a new supplier</p></div>
            <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-6">
                <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <FormField label="Vendor Name" name="name" register={register} errors={errors} required placeholder="Company name" />
                        <FormField label="Category" name="category" type="select" register={register} errors={errors} required options={[{ value: 'feed', label: 'Feed' }, { value: 'medicine', label: 'Medicine' }, { value: 'equipment', label: 'Equipment' }, { value: 'animals', label: 'Animals' }, { value: 'supplies', label: 'Supplies' }, { value: 'other', label: 'Other' }]} />
                        <FormField label="Contact Person" name="contactPerson" register={register} errors={errors} placeholder="Person to contact" />
                        <FormField label="Contact Number" name="contact" register={register} errors={errors} required placeholder="+92-300-1234567" />
                        <FormField label="Email (Optional)" name="email" type="email" register={register} errors={errors} placeholder="vendor@example.com" />
                        <FormField label="Address" name="address" register={register} errors={errors} placeholder="City, Country" className="sm:col-span-2" />
                        <FormField label="Products Supplied" name="products" register={register} errors={errors} placeholder="Comma-separated list" className="sm:col-span-2" />
                        <FormField label="Payment Terms" name="paymentTerms" register={register} errors={errors} placeholder="e.g. cash, 15 days credit" className="sm:col-span-2" />
                        <FormField label="Notes" name="notes" type="textarea" rows={2} register={register} errors={errors} placeholder="Vendor notes" className="sm:col-span-2" />
                    </div>
                    <div className="flex items-center gap-3 pt-4 border-t border-surface-200">
                        <button type="submit" disabled={loading} className="px-6 py-2.5 bg-primary-600 text-white rounded-xl text-sm font-semibold hover:bg-primary-700 disabled:opacity-60">{loading ? 'Saving...' : 'Add Vendor'}</button>
                        <button type="button" onClick={() => navigate(`${prefix}/vendors`)} className="px-6 py-2.5 border border-surface-300 text-surface-600 rounded-xl text-sm font-medium hover:bg-surface-50">Cancel</button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default AddVendor;

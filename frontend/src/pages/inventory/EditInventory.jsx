/**
 * EditInventory - Edit existing inventory item details
 */
import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import FormField from '../../components/ui/FormField';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import inventoryService from '../../services/inventoryService';
import vendorService from '../../services/vendorService';
import { formatCurrency } from '../../utils/helpers';
import { useRoutePrefix } from '../../hooks/useRoutePrefix';

const categoryOptions = [
    { value: 'feed', label: 'Feed' },
    { value: 'medicine', label: 'Medicine' },
    { value: 'supplies', label: 'Supplies' },
    { value: 'equipment', label: 'Equipment' },
    { value: 'other', label: 'Other' },
];

const toDateInput = (value) => value?.slice(0, 10) || '';

const EditInventory = () => {
    const { id } = useParams();
    const { register, handleSubmit, formState: { errors }, reset } = useForm();
    const navigate = useNavigate();
    const prefix = useRoutePrefix();
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [item, setItem] = useState(null);
    const [vendors, setVendors] = useState([]);

    useEffect(() => {
        const fetch = async () => {
            try {
                const [inventoryItem, vendorList] = await Promise.all([
                    inventoryService.getById(id),
                    vendorService.getAll(),
                ]);
                setItem(inventoryItem);
                setVendors(vendorList);
                reset({
                    ...inventoryItem,
                    vendor: inventoryItem.vendor?._id || inventoryItem.vendor || '',
                    expiryDate: toDateInput(inventoryItem.expiryDate),
                });
            } catch (error) {
                toast.error(error.response?.data?.message || 'Item not found');
                navigate(`${prefix}/inventory`);
            } finally {
                setLoading(false);
            }
        };
        fetch();
    }, [id, reset, navigate, prefix]);

    const onSubmit = async (data) => {
        setSaving(true);
        try {
            await inventoryService.update(id, data);
            toast.success('Inventory updated!');
            navigate(`${prefix}/inventory`);
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed to update');
        } finally {
            setSaving(false);
        }
    };

    if (loading) return <LoadingSpinner fullPage />;

    const vendorOptions = vendors.map((vendor) => ({ value: vendor._id, label: vendor.name }));

    return (
        <div className="max-w-4xl mx-auto space-y-6 animate-fade-in-up">
            <div>
                <h1 className="text-2xl font-bold text-surface-800">Edit Inventory Item</h1>
                <p className="text-surface-500 text-sm">Update item details. Use Stock In or Stock Out to change quantity.</p>
            </div>

            {item && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="bg-white rounded-xl border border-surface-200 p-4 shadow-sm">
                        <p className="text-xs text-surface-500 font-medium">Current Stock</p>
                        <p className="text-2xl font-bold text-surface-800 mt-1">{item.quantity} {item.unit}</p>
                    </div>
                    <div className="bg-white rounded-xl border border-surface-200 p-4 shadow-sm">
                        <p className="text-xs text-surface-500 font-medium">Minimum Stock</p>
                        <p className="text-2xl font-bold text-surface-800 mt-1">{item.minStock} {item.unit}</p>
                    </div>
                    <div className="bg-white rounded-xl border border-surface-200 p-4 shadow-sm">
                        <p className="text-xs text-surface-500 font-medium">Unit Cost</p>
                        <p className="text-2xl font-bold text-surface-800 mt-1">{formatCurrency(item.price || 0)}</p>
                    </div>
                </div>
            )}

            <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-6">
                <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
                    <div>
                        <p className="text-sm font-semibold text-surface-700 mb-3">Item Details</p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <FormField label="Item Name" name="name" register={register} errors={errors} required />
                            <FormField label="Item Code" name="itemCode" register={register} errors={errors} />
                            <FormField label="Category" name="category" type="select" register={register} errors={errors} required options={categoryOptions} />
                            <FormField label="Unit" name="unit" register={register} errors={errors} required />
                            <FormField label="Storage Location" name="storageLocation" register={register} errors={errors} />
                            <FormField label="Batch Number" name="batchNumber" register={register} errors={errors} />
                            <FormField label="Expiry Date" name="expiryDate" type="date" register={register} errors={errors} />
                        </div>
                    </div>

                    <div>
                        <p className="text-sm font-semibold text-surface-700 mb-3">Stock Rules</p>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                            <FormField label="Minimum Stock" name="minStock" type="number" register={register} errors={errors} required />
                            <FormField label="Reorder Qty" name="reorderQuantity" type="number" register={register} errors={errors} />
                            <FormField label="Unit Cost (PKR)" name="price" type="number" register={register} errors={errors} required />
                        </div>
                    </div>

                    <div>
                        <p className="text-sm font-semibold text-surface-700 mb-3">Vendor Details</p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <FormField label="Vendor" name="vendor" type="select" register={register} errors={errors} options={vendorOptions} placeholder="Select vendor" />
                            <FormField label="Supplier Name" name="supplier" register={register} errors={errors} placeholder="Use if vendor is not registered yet" />
                            <FormField label="Notes" name="notes" type="textarea" rows={2} register={register} errors={errors} className="sm:col-span-2" />
                        </div>
                    </div>

                    <div className="flex items-center gap-3 pt-4 border-t border-surface-200">
                        <button type="submit" disabled={saving} className="px-6 py-2.5 bg-primary-600 text-white rounded-xl text-sm font-semibold hover:bg-primary-700 disabled:opacity-60">{saving ? 'Saving...' : 'Update Item'}</button>
                        <button type="button" onClick={() => navigate(`${prefix}/inventory`)} className="px-6 py-2.5 border border-surface-300 text-surface-600 rounded-xl text-sm font-medium hover:bg-surface-50">Cancel</button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default EditInventory;

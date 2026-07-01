/**
 * AddInventory - Form to add a new inventory item
 */
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import FormField from '../../components/ui/FormField';
import inventoryService from '../../services/inventoryService';
import vendorService from '../../services/vendorService';
import { useRoutePrefix } from '../../hooks/useRoutePrefix';

const categoryOptions = [
    { value: 'feed', label: 'Feed' },
    { value: 'medicine', label: 'Medicine' },
    { value: 'supplies', label: 'Supplies' },
    { value: 'equipment', label: 'Equipment' },
    { value: 'other', label: 'Other' },
];

const AddInventory = () => {
    const { register, handleSubmit, formState: { errors } } = useForm({
        defaultValues: { quantity: 0, minStock: 0, reorderQuantity: 0, price: 0 },
    });
    const navigate = useNavigate();
    const prefix = useRoutePrefix();
    const [loading, setLoading] = useState(false);
    const [vendors, setVendors] = useState([]);

    useEffect(() => {
        const fetchVendors = async () => {
            try {
                setVendors(await vendorService.getAll());
            } catch {
                setVendors([]);
            }
        };
        fetchVendors();
    }, []);

    const onSubmit = async (data) => {
        setLoading(true);
        try {
            await inventoryService.create(data);
            toast.success('Inventory item added!');
            navigate(`${prefix}/inventory`);
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed to add item');
        } finally {
            setLoading(false);
        }
    };

    const vendorOptions = vendors.map((vendor) => ({ value: vendor._id, label: vendor.name }));

    return (
        <div className="max-w-4xl mx-auto space-y-6 animate-fade-in-up">
            <div>
                <h1 className="text-2xl font-bold text-surface-800">Add Inventory Item</h1>
                <p className="text-surface-500 text-sm">Add feed, medicine, supplies, or equipment used inside the farm</p>
            </div>
            <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-6">
                <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
                    <div>
                        <p className="text-sm font-semibold text-surface-700 mb-3">Item Details</p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <FormField label="Item Name" name="name" register={register} errors={errors} required placeholder="e.g. Cattle Feed Premium" />
                            <FormField label="Item Code" name="itemCode" register={register} errors={errors} placeholder="e.g. FEED-001" />
                            <FormField label="Category" name="category" type="select" register={register} errors={errors} required options={categoryOptions} />
                            <FormField label="Unit" name="unit" register={register} errors={errors} required placeholder="e.g. kg, pcs, liters" />
                            <FormField label="Storage Location" name="storageLocation" register={register} errors={errors} placeholder="e.g. Feed Room A" />
                            <FormField label="Batch Number" name="batchNumber" register={register} errors={errors} placeholder="Optional batch number" />
                            <FormField label="Expiry Date" name="expiryDate" type="date" register={register} errors={errors} />
                        </div>
                    </div>

                    <div>
                        <p className="text-sm font-semibold text-surface-700 mb-3">Stock Levels</p>
                        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                            <FormField label="Opening Quantity" name="quantity" type="number" register={register} errors={errors} required placeholder="0" />
                            <FormField label="Minimum Stock" name="minStock" type="number" register={register} errors={errors} required placeholder="20" />
                            <FormField label="Reorder Qty" name="reorderQuantity" type="number" register={register} errors={errors} placeholder="100" />
                            <FormField label="Unit Cost (PKR)" name="price" type="number" register={register} errors={errors} required placeholder="2500" />
                        </div>
                    </div>

                    <div>
                        <p className="text-sm font-semibold text-surface-700 mb-3">Vendor Details</p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <FormField label="Vendor" name="vendor" type="select" register={register} errors={errors} options={vendorOptions} placeholder="Select vendor" />
                            <FormField label="Supplier Name" name="supplier" register={register} errors={errors} placeholder="Use if vendor is not registered yet" />
                            <FormField label="Invoice Number" name="invoiceNumber" register={register} errors={errors} placeholder="Optional invoice number" />
                            <FormField label="Notes" name="notes" type="textarea" rows={2} register={register} errors={errors} placeholder="Storage or purchase notes" />
                        </div>
                    </div>

                    <div className="flex items-center gap-3 pt-4 border-t border-surface-200">
                        <button type="submit" disabled={loading} className="px-6 py-2.5 bg-primary-600 text-white rounded-xl text-sm font-semibold hover:bg-primary-700 disabled:opacity-60">{loading ? 'Saving...' : 'Add Item'}</button>
                        <button type="button" onClick={() => navigate(`${prefix}/inventory`)} className="px-6 py-2.5 border border-surface-300 text-surface-600 rounded-xl text-sm font-medium hover:bg-surface-50">Cancel</button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default AddInventory;

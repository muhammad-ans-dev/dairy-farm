/**
 * StockOut - Record inventory used, wasted, or returned
 */
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import FormField from '../../components/ui/FormField';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import inventoryService from '../../services/inventoryService';
import { useRoutePrefix } from '../../hooks/useRoutePrefix';

const typeOptions = [
    { value: 'usage', label: 'Used in Farm' },
    { value: 'waste', label: 'Wasted / Damaged' },
    { value: 'return_to_vendor', label: 'Returned to Vendor' },
    { value: 'adjustment_out', label: 'Stock Correction' },
];

const StockOut = () => {
    const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm({
        defaultValues: { type: 'usage', date: new Date().toISOString().slice(0, 10) },
    });
    const navigate = useNavigate();
    const prefix = useRoutePrefix();
    const [searchParams] = useSearchParams();
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const selectedItemId = watch('inventory');
    const selectedItem = items.find((item) => item._id === selectedItemId);

    useEffect(() => {
        const fetch = async () => {
            try {
                const inventoryItems = await inventoryService.getAll();
                setItems(inventoryItems);
                const preselected = searchParams.get('item');
                if (preselected) setValue('inventory', preselected);
            } catch (error) {
                toast.error(error.response?.data?.message || 'Failed to load stock data');
            } finally {
                setLoading(false);
            }
        };
        fetch();
    }, [searchParams, setValue]);

    const onSubmit = async (data) => {
        if (!data.inventory) {
            toast.error('Please select an inventory item');
            return;
        }

        setSaving(true);
        try {
            await inventoryService.stockOut(data.inventory, data);
            toast.success('Stock usage recorded');
            navigate(`${prefix}/inventory`);
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed to record stock usage');
        } finally {
            setSaving(false);
        }
    };

    if (loading) return <LoadingSpinner fullPage />;

    const itemOptions = items.map((item) => ({
        value: item._id,
        label: `${item.name} (${item.quantity} ${item.unit})`,
    }));

    return (
        <div className="max-w-3xl mx-auto space-y-6 animate-fade-in-up">
            <div>
                <h1 className="text-2xl font-bold text-surface-800">Stock Out</h1>
                <p className="text-surface-500 text-sm">Record feed, medicine, supplies, waste, or returns used by farm operations</p>
            </div>

            {selectedItem && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="bg-white rounded-xl border border-surface-200 p-4 shadow-sm">
                        <p className="text-xs text-surface-500 font-medium">Available Stock</p>
                        <p className="text-2xl font-bold text-surface-800 mt-1">{selectedItem.quantity} {selectedItem.unit}</p>
                    </div>
                    <div className="bg-white rounded-xl border border-surface-200 p-4 shadow-sm">
                        <p className="text-xs text-surface-500 font-medium">Minimum Stock</p>
                        <p className="text-2xl font-bold text-surface-800 mt-1">{selectedItem.minStock} {selectedItem.unit}</p>
                    </div>
                    <div className="bg-white rounded-xl border border-surface-200 p-4 shadow-sm">
                        <p className="text-xs text-surface-500 font-medium">Storage</p>
                        <p className="text-lg font-bold text-surface-800 mt-1">{selectedItem.storageLocation || 'Not set'}</p>
                    </div>
                </div>
            )}

            <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-6">
                <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <FormField label="Inventory Item" name="inventory" type="select" register={register} errors={errors} required options={itemOptions} placeholder="Select item" />
                        <FormField label="Movement Type" name="type" type="select" register={register} errors={errors} required options={typeOptions} />
                        <FormField label="Quantity Removed" name="quantity" type="number" register={register} errors={errors} required placeholder="20" />
                        <FormField label="Date" name="date" type="date" register={register} errors={errors} required />
                        <FormField className="sm:col-span-2" label="Reason" name="reason" register={register} errors={errors} required placeholder="e.g. Daily feed for livestock, medicine used for treatment" />
                        <FormField className="sm:col-span-2" label="Notes" name="notes" type="textarea" rows={3} register={register} errors={errors} placeholder="Optional details" />
                    </div>

                    <div className="flex items-center gap-3 pt-4 border-t border-surface-200">
                        <button type="submit" disabled={saving} className="px-6 py-2.5 bg-primary-600 text-white rounded-xl text-sm font-semibold hover:bg-primary-700 disabled:opacity-60">{saving ? 'Saving...' : 'Record Stock Out'}</button>
                        <button type="button" onClick={() => navigate(`${prefix}/inventory`)} className="px-6 py-2.5 border border-surface-300 text-surface-600 rounded-xl text-sm font-medium hover:bg-surface-50">Cancel</button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default StockOut;

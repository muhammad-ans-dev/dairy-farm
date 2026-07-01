/**
 * StockIn - Record purchased or added inventory stock
 */
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import FormField from '../../components/ui/FormField';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import inventoryService from '../../services/inventoryService';
import vendorService from '../../services/vendorService';
import { formatCurrency } from '../../utils/helpers';
import { useRoutePrefix } from '../../hooks/useRoutePrefix';

const typeOptions = [
    { value: 'purchase', label: 'Purchase from Vendor' },
    { value: 'adjustment_in', label: 'Stock Correction' },
];

const paymentOptions = [
    { value: 'unpaid', label: 'Unpaid' },
    { value: 'partial', label: 'Partial Paid' },
    { value: 'paid', label: 'Paid' },
];

const paymentMethodOptions = [
    { value: 'cash', label: 'Cash' },
    { value: 'bank_transfer', label: 'Bank Transfer' },
    { value: 'card', label: 'Card' },
    { value: 'cheque', label: 'Cheque' },
    { value: 'other', label: 'Other' },
];

const toAmount = (value) => {
    const numberValue = Number(value);
    return Number.isFinite(numberValue) ? numberValue : 0;
};

const StockIn = () => {
    const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm({
        defaultValues: { type: 'purchase', date: new Date().toISOString().slice(0, 10), paymentStatus: 'unpaid', amountPaid: 0, paymentMethod: 'cash' },
    });
    const navigate = useNavigate();
    const prefix = useRoutePrefix();
    const [searchParams] = useSearchParams();
    const [items, setItems] = useState([]);
    const [vendors, setVendors] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const selectedItemId = watch('inventory');
    const movementType = watch('type');
    const paymentStatus = watch('paymentStatus');
    const quantity = watch('quantity');
    const unitCost = watch('unitCost');
    const amountPaid = watch('amountPaid');
    const selectedItem = items.find((item) => item._id === selectedItemId);
    const totalCost = toAmount(quantity) * toAmount(unitCost);
    const visibleAmountPaid = paymentStatus === 'paid' ? totalCost : toAmount(amountPaid);
    const balanceDue = Math.max(totalCost - visibleAmountPaid, 0);

    useEffect(() => {
        const fetch = async () => {
            try {
                const [inventoryItems, vendorList] = await Promise.all([
                    inventoryService.getAll(),
                    vendorService.getAll(),
                ]);
                setItems(inventoryItems);
                setVendors(vendorList.filter((vendor) => vendor.status !== 'inactive'));
                const preselected = searchParams.get('item');
                if (preselected) setValue('inventory', preselected);
                const preselectedVendor = searchParams.get('vendor');
                if (preselectedVendor) setValue('vendor', preselectedVendor);
            } catch (error) {
                toast.error(error.response?.data?.message || 'Failed to load stock data');
            } finally {
                setLoading(false);
            }
        };
        fetch();
    }, [searchParams, setValue]);

    useEffect(() => {
        if (!selectedItem) return;
        if (selectedItem.vendor?._id || selectedItem.vendor) {
            setValue('vendor', selectedItem.vendor?._id || selectedItem.vendor);
        }
        if (selectedItem.price !== undefined) {
            setValue('unitCost', selectedItem.price);
        }
    }, [selectedItem, setValue]);

    const onSubmit = async (data) => {
        if (!data.inventory) {
            toast.error('Please select an inventory item');
            return;
        }

        const submittedTotalCost = toAmount(data.quantity) * toAmount(data.unitCost);
        if (data.type === 'purchase' && submittedTotalCost > 0 && data.paymentStatus === 'partial' && toAmount(data.amountPaid) <= 0) {
            toast.error('Please enter the amount paid for a partial payment');
            return;
        }

        if (data.paymentStatus === 'paid') data.amountPaid = submittedTotalCost;
        if (data.paymentStatus === 'unpaid') data.amountPaid = 0;
        data.totalCost = submittedTotalCost || undefined;
        if (data.type !== 'purchase') {
            delete data.paymentStatus;
            delete data.amountPaid;
            delete data.paymentDueDate;
            delete data.paymentMethod;
            delete data.totalCost;
        }

        setSaving(true);
        try {
            await inventoryService.stockIn(data.inventory, data);
            toast.success('Stock added successfully');
            navigate(`${prefix}/inventory`);
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed to add stock');
        } finally {
            setSaving(false);
        }
    };

    if (loading) return <LoadingSpinner fullPage />;

    const itemOptions = items.map((item) => ({
        value: item._id,
        label: `${item.name} (${item.quantity} ${item.unit})`,
    }));
    const vendorOptions = vendors.map((vendor) => ({ value: vendor._id, label: vendor.name }));

    return (
        <div className="max-w-4xl mx-auto space-y-6 animate-fade-in-up">
            <div>
                <h1 className="text-2xl font-bold text-surface-800">Stock In</h1>
                <p className="text-surface-500 text-sm">Record inventory purchased from vendors or added through correction</p>
            </div>

            {selectedItem && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="bg-white rounded-xl border border-surface-200 p-4 shadow-sm">
                        <p className="text-xs text-surface-500 font-medium">Current Stock</p>
                        <p className="text-2xl font-bold text-surface-800 mt-1">{selectedItem.quantity} {selectedItem.unit}</p>
                    </div>
                    <div className="bg-white rounded-xl border border-surface-200 p-4 shadow-sm">
                        <p className="text-xs text-surface-500 font-medium">Vendor</p>
                        <p className="text-lg font-bold text-surface-800 mt-1">{selectedItem.vendor?.name || selectedItem.supplier || 'Not set'}</p>
                    </div>
                    <div className="bg-white rounded-xl border border-surface-200 p-4 shadow-sm">
                        <p className="text-xs text-surface-500 font-medium">Unit Cost</p>
                        <p className="text-lg font-bold text-surface-800 mt-1">{formatCurrency(selectedItem.price || 0)}</p>
                    </div>
                </div>
            )}

            <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-6">
                <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <FormField label="Inventory Item" name="inventory" type="select" register={register} errors={errors} required options={itemOptions} placeholder="Select item" />
                        <FormField label="Movement Type" name="type" type="select" register={register} errors={errors} required options={typeOptions} />
                        <FormField label="Quantity Added" name="quantity" type="number" register={register} errors={errors} required placeholder="100" />
                        <FormField label="Date" name="date" type="date" register={register} errors={errors} required />
                        <FormField label="Vendor" name="vendor" type="select" register={register} errors={errors} options={vendorOptions} placeholder="Select vendor" />
                        <FormField label="Vendor Name" name="vendorName" register={register} errors={errors} placeholder="Use if vendor is not registered" />
                        <FormField label="Invoice Number" name="invoiceNumber" register={register} errors={errors} placeholder="Invoice or bill number" />
                        <FormField label="Unit Cost (PKR)" name="unitCost" type="number" register={register} errors={errors} placeholder="Cost per unit" />
                        {movementType === 'purchase' && (
                            <>
                                <FormField label="Payment Status" name="paymentStatus" type="select" register={register} errors={errors} options={paymentOptions} />
                                <FormField label="Amount Paid (PKR)" name="amountPaid" type="number" register={register} errors={errors} placeholder="0" />
                                <FormField label="Payment Method" name="paymentMethod" type="select" register={register} errors={errors} options={paymentMethodOptions} />
                                <FormField label="Payment Due Date" name="paymentDueDate" type="date" register={register} errors={errors} />
                                <div className="rounded-xl border border-surface-200 bg-surface-50 p-4">
                                    <p className="text-xs text-surface-500 font-medium">Payment Summary</p>
                                    <div className="mt-2 space-y-1 text-sm">
                                        <div className="flex items-center justify-between gap-3">
                                            <span className="text-surface-500">Total Cost</span>
                                            <span className="font-semibold text-surface-800">{formatCurrency(totalCost || 0)}</span>
                                        </div>
                                        <div className="flex items-center justify-between gap-3">
                                            <span className="text-surface-500">Balance Due</span>
                                            <span className={`font-semibold ${balanceDue > 0 ? 'text-red-600' : 'text-emerald-600'}`}>{formatCurrency(balanceDue)}</span>
                                        </div>
                                    </div>
                                </div>
                            </>
                        )}
                        <FormField label="Batch Number" name="batchNumber" register={register} errors={errors} placeholder="Optional batch number" />
                        <FormField label="Expiry Date" name="expiryDate" type="date" register={register} errors={errors} />
                        <FormField label="Storage Location" name="storageLocation" register={register} errors={errors} placeholder="Where this stock is stored" />
                        <FormField label="Notes" name="notes" type="textarea" rows={2} register={register} errors={errors} placeholder="Purchase or correction notes" />
                    </div>

                    <div className="flex items-center gap-3 pt-4 border-t border-surface-200">
                        <button type="submit" disabled={saving} className="px-6 py-2.5 bg-primary-600 text-white rounded-xl text-sm font-semibold hover:bg-primary-700 disabled:opacity-60">{saving ? 'Saving...' : 'Add Stock'}</button>
                        <button type="button" onClick={() => navigate(`${prefix}/inventory`)} className="px-6 py-2.5 border border-surface-300 text-surface-600 rounded-xl text-sm font-medium hover:bg-surface-50">Cancel</button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default StockIn;

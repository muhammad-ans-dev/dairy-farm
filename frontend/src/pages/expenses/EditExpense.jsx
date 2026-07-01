/**
 * EditExpense - Edit an existing expense
 */
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import FormField from '../../components/ui/FormField';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import expenseService from '../../services/expenseService';
import vendorService from '../../services/vendorService';
import { formatCurrency } from '../../utils/helpers';
import { useRoutePrefix } from '../../hooks/useRoutePrefix';

const categoryOptions = [
    { value: 'feed', label: 'Feed' },
    { value: 'medical', label: 'Medical' },
    { value: 'animals', label: 'Animals' },
    { value: 'supplies', label: 'Supplies' },
    { value: 'equipment', label: 'Equipment' },
    { value: 'utilities', label: 'Utilities' },
    { value: 'salary', label: 'Salary' },
    { value: 'maintenance', label: 'Maintenance' },
    { value: 'transport', label: 'Transport' },
    { value: 'other', label: 'Other' },
];

const paymentOptions = [
    { value: 'paid', label: 'Paid' },
    { value: 'partial', label: 'Partial / Advance Paid' },
    { value: 'unpaid', label: 'Unpaid' },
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

const toDateInput = (date) => (date ? new Date(date).toISOString().slice(0, 10) : '');

const sourceLabel = (source) => ({
    inventory_purchase: 'Inventory Stock In',
    animal_purchase: 'Sales Purchase Animal',
    animal_health: 'Animal Health Record',
    animal_vaccination: 'Animal Vaccination',
}[source] || 'another module');

const EditExpense = () => {
    const { id } = useParams();
    const { register, handleSubmit, watch, setValue, formState: { errors }, reset } = useForm();
    const navigate = useNavigate();
    const prefix = useRoutePrefix();
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [vendors, setVendors] = useState([]);
    const [expenseSource, setExpenseSource] = useState('manual');
    const amount = watch('amount');
    const amountPaid = watch('amountPaid');
    const paymentStatus = watch('paymentStatus');
    const selectedVendorId = watch('vendor');
    const totalAmount = toAmount(amount);
    const visiblePaid = paymentStatus === 'paid' ? totalAmount : paymentStatus === 'unpaid' ? 0 : toAmount(amountPaid);
    const balanceDue = Math.max(totalAmount - visiblePaid, 0);

    useEffect(() => {
        const fetch = async () => {
            try {
                const [expense, vendorList] = await Promise.all([
                    expenseService.getById(id),
                    vendorService.getAll(),
                ]);
                setVendors(vendorList.filter((vendor) => vendor.status !== 'inactive'));
                setExpenseSource(expense.source || 'manual');
                reset({
                    ...expense,
                    vendor: expense.vendor?._id || expense.vendor || '',
                    date: toDateInput(expense.date),
                    paymentDueDate: toDateInput(expense.paymentDueDate),
                    amountPaid: expense.amountPaid || 0,
                    paymentStatus: expense.paymentStatus || 'paid',
                    paymentMethod: expense.paymentMethod || '',
                });
            } catch {
                toast.error('Expense not found');
                navigate(`${prefix}/expenses`);
            } finally {
                setLoading(false);
            }
        };
        fetch();
    }, [id, reset, navigate, prefix]);

    useEffect(() => {
        const selectedVendor = vendors.find((vendor) => vendor._id === selectedVendorId);
        if (selectedVendor) setValue('paidTo', selectedVendor.name);
    }, [selectedVendorId, setValue, vendors]);

    const onSubmit = async (data) => {
        const submittedAmount = toAmount(data.amount);
        if (data.paymentStatus === 'partial' && toAmount(data.amountPaid) <= 0) {
            toast.error('Please enter the advance or paid amount');
            return;
        }

        if (data.paymentStatus === 'paid') data.amountPaid = submittedAmount;
        if (data.paymentStatus === 'unpaid') data.amountPaid = 0;

        setSaving(true);
        try {
            await expenseService.update(id, data);
            toast.success('Expense updated!');
            navigate(`${prefix}/expenses`);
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
                <h1 className="text-2xl font-bold text-surface-800">Edit Expense</h1>
                {expenseSource !== 'manual' && (
                    <p className="text-surface-500 text-sm">This expense is synced from {sourceLabel(expenseSource)}. Payment changes also update the source record.</p>
                )}
            </div>
            <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-6">
                <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <FormField label="Title" name="title" register={register} errors={errors} required />
                        <FormField label="Category" name="category" type="select" register={register} errors={errors} required options={categoryOptions} />
                        <FormField label="Amount (PKR)" name="amount" type="number" register={register} errors={errors} required />
                        <FormField label="Date" name="date" type="date" register={register} errors={errors} required />
                        <FormField label="Vendor" name="vendor" type="select" register={register} errors={errors} options={vendorOptions} placeholder="Select vendor" />
                        <FormField label="Paid To" name="paidTo" register={register} errors={errors} required />
                        <FormField label="Invoice Number" name="invoiceNumber" register={register} errors={errors} />
                        <FormField label="Payment Method" name="paymentMethod" type="select" register={register} errors={errors} options={paymentMethodOptions} />
                        <FormField label="Payment Status" name="paymentStatus" type="select" register={register} errors={errors} options={paymentOptions} />
                        <FormField label="Advance / Paid Amount (PKR)" name="amountPaid" type="number" register={register} errors={errors} />
                        <FormField label="Payment Due Date" name="paymentDueDate" type="date" register={register} errors={errors} />
                        <div className="rounded-xl border border-surface-200 bg-surface-50 p-4">
                            <p className="text-xs text-surface-500 font-medium">Payment Summary</p>
                            <div className="mt-2 space-y-1 text-sm">
                                <div className="flex items-center justify-between gap-3">
                                    <span className="text-surface-500">Total Amount</span>
                                    <span className="font-semibold text-surface-800">{formatCurrency(totalAmount || 0)}</span>
                                </div>
                                <div className="flex items-center justify-between gap-3">
                                    <span className="text-surface-500">Paid / Advance</span>
                                    <span className="font-semibold text-emerald-600">{formatCurrency(visiblePaid || 0)}</span>
                                </div>
                                <div className="flex items-center justify-between gap-3">
                                    <span className="text-surface-500">Balance Due</span>
                                    <span className={`font-semibold ${balanceDue > 0 ? 'text-red-600' : 'text-emerald-600'}`}>{formatCurrency(balanceDue)}</span>
                                </div>
                            </div>
                        </div>
                        <FormField label="Description" name="description" type="textarea" register={register} errors={errors} className="sm:col-span-2" />
                    </div>
                    <div className="flex items-center gap-3 pt-4 border-t border-surface-200">
                        <button type="submit" disabled={saving} className="px-6 py-2.5 bg-primary-600 text-white rounded-xl text-sm font-semibold hover:bg-primary-700 disabled:opacity-60">{saving ? 'Saving...' : 'Update Expense'}</button>
                        <button type="button" onClick={() => navigate(`${prefix}/expenses`)} className="px-6 py-2.5 border border-surface-300 text-surface-600 rounded-xl text-sm font-medium hover:bg-surface-50">Cancel</button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default EditExpense;

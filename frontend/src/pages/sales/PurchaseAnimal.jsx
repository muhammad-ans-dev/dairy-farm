/**
 * PurchaseAnimal - Form for purchasing/acquiring animals
 */
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import FormField from '../../components/ui/FormField';
import salesService from '../../services/salesService';
import vendorService from '../../services/vendorService';
import branchService from '../../services/branchService';
import { formatCurrency } from '../../utils/helpers';
import { useRoutePrefix } from '../../hooks/useRoutePrefix';
import { useAuth } from '../../hooks/useAuth';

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

const PurchaseAnimal = () => {
    const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm({
        defaultValues: {
            date: new Date().toISOString().slice(0, 10),
            healthStatus: 'healthy',
            paymentStatus: 'paid',
            amountPaid: 0,
            paymentMethod: 'cash',
        },
    });
    const navigate = useNavigate();
    const prefix = useRoutePrefix();
    const { adminUser } = useAuth();
    const [loading, setLoading] = useState(false);
    const [vendors, setVendors] = useState([]);
    const [branches, setBranches] = useState([]);
    const [branchesLoading, setBranchesLoading] = useState(false);
    const isOwner = adminUser?.role === 'owner';
    const price = watch('price');
    const amountPaid = watch('amountPaid');
    const paymentStatus = watch('paymentStatus');
    const selectedVendorId = watch('vendor');
    const totalAmount = toAmount(price);
    const visiblePaid = paymentStatus === 'paid' ? totalAmount : paymentStatus === 'unpaid' ? 0 : toAmount(amountPaid);
    const balanceDue = Math.max(totalAmount - visiblePaid, 0);

    useEffect(() => {
        const fetchVendors = async () => {
            try {
                const vendorList = await vendorService.getAll();
                setVendors(vendorList.filter((vendor) => vendor.status !== 'inactive'));
            } catch (error) {
                console.error('Load vendors error:', error);
            }
        };
        fetchVendors();
    }, []);

    useEffect(() => {
        const selectedVendor = vendors.find((vendor) => vendor._id === selectedVendorId);
        if (selectedVendor) setValue('party', selectedVendor.name);
    }, [selectedVendorId, setValue, vendors]);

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
        const submittedPrice = toAmount(data.price);
        if (data.paymentStatus === 'partial' && toAmount(data.amountPaid) <= 0) {
            toast.error('Please enter the advance or paid amount');
            return;
        }

        if (data.paymentStatus === 'paid') data.amountPaid = submittedPrice;
        if (data.paymentStatus === 'unpaid') data.amountPaid = 0;

        setLoading(true);
        try {
            await salesService.purchaseAnimal(data);
            toast.success('Animal purchased successfully!');
            navigate(`${prefix}/sales/transactions`);
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed to record purchase');
        } finally {
            setLoading(false);
        }
    };

    const vendorOptions = vendors.map((vendor) => ({
        value: vendor._id,
        label: `${vendor.name}${vendor.category ? ` (${vendor.category})` : ''}`,
    }));
    const branchOptions = branches.map((branch) => ({
        value: branch._id,
        label: `${branch.name}${branch.location ? ` — ${branch.location}` : ''}`,
    }));

    return (
        <div className="max-w-4xl mx-auto space-y-6 animate-fade-in-up">
            <div>
                <h1 className="text-2xl font-bold text-surface-800">Purchase Animal</h1>
                <p className="text-surface-500 text-sm">Record animal purchase, payment, vendor, and due amount</p>
            </div>
            <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-6">
                <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <FormField label="Animal Tag" name="animalTag" register={register} errors={errors} required placeholder="e.g. COW-006" />
                        <FormField label="Animal Name" name="name" register={register} errors={errors} required placeholder="e.g. Luna" />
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
                                options={branchOptions}
                            />
                        )}
                        <FormField label="Price (PKR)" name="price" type="number" register={register} errors={errors} required placeholder="350000" />
                        <FormField label="Seller Vendor" name="vendor" type="select" register={register} errors={errors} options={vendorOptions} placeholder="Select vendor if registered" />
                        <FormField label="Seller / Party" name="party" register={register} errors={errors} required placeholder="Seller name" />
                        <FormField label="Seller Contact" name="partyContact" register={register} errors={errors} placeholder="Optional contact number" />
                        <FormField label="Purchase Date" name="date" type="date" register={register} errors={errors} required />
                        <FormField label="Invoice Number" name="invoiceNumber" register={register} errors={errors} placeholder="Bill or invoice number" />
                        <FormField label="Payment Method" name="paymentMethod" type="select" register={register} errors={errors} options={paymentMethodOptions} />
                        <FormField label="Payment Status" name="paymentStatus" type="select" register={register} errors={errors} options={paymentOptions} />
                        <FormField label="Advance / Paid Amount (PKR)" name="amountPaid" type="number" register={register} errors={errors} placeholder="0" />
                        <FormField label="Payment Due Date" name="paymentDueDate" type="date" register={register} errors={errors} />
                        <div className="rounded-xl border border-surface-200 bg-surface-50 p-4">
                            <p className="text-xs text-surface-500 font-medium">Payment Summary</p>
                            <div className="mt-2 space-y-1 text-sm">
                                <div className="flex items-center justify-between gap-3">
                                    <span className="text-surface-500">Purchase Price</span>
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
                        <FormField label="Notes" name="notes" type="textarea" register={register} errors={errors} placeholder="Additional details..." className="sm:col-span-2" />
                    </div>
                    <div className="flex items-center gap-3 pt-4 border-t border-surface-200">
                        <button type="submit" disabled={loading} className="px-6 py-2.5 bg-primary-600 text-white rounded-xl text-sm font-semibold hover:bg-primary-700 disabled:opacity-60">{loading ? 'Recording...' : 'Record Purchase'}</button>
                        <button type="button" onClick={() => navigate(`${prefix}/sales/transactions`)} className="px-6 py-2.5 border border-surface-300 text-surface-600 rounded-xl text-sm font-medium hover:bg-surface-50">Cancel</button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default PurchaseAnimal;

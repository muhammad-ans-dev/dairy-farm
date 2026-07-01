/**
 * SellAnimal - Form for selling animals
 */
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import FormField from '../../components/ui/FormField';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import animalService from '../../services/animalService';
import salesService from '../../services/salesService';
import { formatCurrency } from '../../utils/helpers';
import { useRoutePrefix } from '../../hooks/useRoutePrefix';

const paymentOptions = [
    { value: 'paid', label: 'Paid' },
    { value: 'partial', label: 'Partial / Advance Received' },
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

const SellAnimal = () => {
    const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm({
        defaultValues: {
            date: new Date().toISOString().slice(0, 10),
            paymentStatus: 'paid',
            amountPaid: 0,
            paymentMethod: 'cash',
        },
    });
    const navigate = useNavigate();
    const prefix = useRoutePrefix();
    const [saving, setSaving] = useState(false);
    const [loading, setLoading] = useState(true);
    const [animals, setAnimals] = useState([]);
    const animalTag = watch('animalTag');
    const price = watch('price');
    const amountPaid = watch('amountPaid');
    const paymentStatus = watch('paymentStatus');
    const selectedAnimal = animals.find((animal) => animal.tag === animalTag);
    const totalAmount = toAmount(price);
    const visiblePaid = paymentStatus === 'paid' ? totalAmount : paymentStatus === 'unpaid' ? 0 : toAmount(amountPaid);
    const balanceDue = Math.max(totalAmount - visiblePaid, 0);

    useEffect(() => {
        const fetchAnimals = async () => {
            try {
                const animalList = await animalService.getAll();
                setAnimals(animalList.filter(
                    (animal) => animal.status === 'active' && animal.branch && animal.branch.isActive !== false
                ));
            } catch (error) {
                toast.error(error.response?.data?.message || 'Failed to load animals');
            } finally {
                setLoading(false);
            }
        };
        fetchAnimals();
    }, []);

    useEffect(() => {
        if (selectedAnimal?.breed) setValue('breed', selectedAnimal.breed);
    }, [selectedAnimal, setValue]);

    const onSubmit = async (data) => {
        const submittedPrice = toAmount(data.price);
        if (data.paymentStatus === 'partial' && toAmount(data.amountPaid) <= 0) {
            toast.error('Please enter the advance or received amount');
            return;
        }

        if (data.paymentStatus === 'paid') data.amountPaid = submittedPrice;
        if (data.paymentStatus === 'unpaid') data.amountPaid = 0;

        setSaving(true);
        try {
            await salesService.sellAnimal(data);
            toast.success('Animal sale recorded!');
            navigate(`${prefix}/sales/transactions`);
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed to record sale');
        } finally {
            setSaving(false);
        }
    };

    if (loading) return <LoadingSpinner fullPage />;

    const animalOptions = animals.map((animal) => ({
        value: animal.tag,
        label: `${animal.tag} - ${animal.name} (${animal.breed || 'Breed not set'})`,
    }));

    return (
        <div className="max-w-4xl mx-auto space-y-6 animate-fade-in-up">
            <div>
                <h1 className="text-2xl font-bold text-surface-800">Sell Animal</h1>
                <p className="text-surface-500 text-sm">Record sale amount, received payment, and customer due balance</p>
            </div>

            {selectedAnimal && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="bg-white rounded-xl border border-surface-200 p-4 shadow-sm">
                        <p className="text-xs text-surface-500 font-medium">Animal</p>
                        <p className="text-lg font-bold text-surface-800 mt-1">{selectedAnimal.name}</p>
                    </div>
                    <div className="bg-white rounded-xl border border-surface-200 p-4 shadow-sm">
                        <p className="text-xs text-surface-500 font-medium">Breed</p>
                        <p className="text-lg font-bold text-surface-800 mt-1">{selectedAnimal.breed || '-'}</p>
                    </div>
                    <div className="bg-white rounded-xl border border-surface-200 p-4 shadow-sm">
                        <p className="text-xs text-surface-500 font-medium">Health</p>
                        <p className="text-lg font-bold text-surface-800 mt-1 capitalize">{selectedAnimal.healthStatus || '-'}</p>
                    </div>
                </div>
            )}

            <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-6">
                <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <FormField label="Animal" name="animalTag" type="select" register={register} errors={errors} required options={animalOptions} placeholder="Select animal" />
                        <FormField label="Breed" name="breed" register={register} errors={errors} required placeholder="Auto-filled from animal" />
                        <FormField label="Sale Price (PKR)" name="price" type="number" register={register} errors={errors} required placeholder="280000" />
                        <FormField label="Buyer / Customer" name="party" register={register} errors={errors} required placeholder="Buyer name" />
                        <FormField label="Buyer Contact" name="partyContact" register={register} errors={errors} placeholder="Optional contact number" />
                        <FormField label="Sale Date" name="date" type="date" register={register} errors={errors} required />
                        <FormField label="Receipt Number" name="receiptNumber" register={register} errors={errors} placeholder="Receipt or reference number" />
                        <FormField label="Payment Method" name="paymentMethod" type="select" register={register} errors={errors} options={paymentMethodOptions} />
                        <FormField label="Payment Status" name="paymentStatus" type="select" register={register} errors={errors} options={paymentOptions} />
                        <FormField label="Advance / Received Amount (PKR)" name="amountPaid" type="number" register={register} errors={errors} placeholder="0" />
                        <FormField label="Payment Due Date" name="paymentDueDate" type="date" register={register} errors={errors} />
                        <div className="rounded-xl border border-surface-200 bg-surface-50 p-4">
                            <p className="text-xs text-surface-500 font-medium">Payment Summary</p>
                            <div className="mt-2 space-y-1 text-sm">
                                <div className="flex items-center justify-between gap-3">
                                    <span className="text-surface-500">Sale Price</span>
                                    <span className="font-semibold text-surface-800">{formatCurrency(totalAmount || 0)}</span>
                                </div>
                                <div className="flex items-center justify-between gap-3">
                                    <span className="text-surface-500">Received / Advance</span>
                                    <span className="font-semibold text-emerald-600">{formatCurrency(visiblePaid || 0)}</span>
                                </div>
                                <div className="flex items-center justify-between gap-3">
                                    <span className="text-surface-500">Balance Due</span>
                                    <span className={`font-semibold ${balanceDue > 0 ? 'text-red-600' : 'text-emerald-600'}`}>{formatCurrency(balanceDue)}</span>
                                </div>
                            </div>
                        </div>
                        <FormField label="Notes" name="notes" type="textarea" register={register} errors={errors} placeholder="Reason for sale..." className="sm:col-span-2" />
                    </div>
                    <div className="flex items-center gap-3 pt-4 border-t border-surface-200">
                        <button type="submit" disabled={saving} className="px-6 py-2.5 bg-primary-600 text-white rounded-xl text-sm font-semibold hover:bg-primary-700 disabled:opacity-60">{saving ? 'Recording...' : 'Record Sale'}</button>
                        <button type="button" onClick={() => navigate(`${prefix}/sales/transactions`)} className="px-6 py-2.5 border border-surface-300 text-surface-600 rounded-xl text-sm font-medium hover:bg-surface-50">Cancel</button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default SellAnimal;

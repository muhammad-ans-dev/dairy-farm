import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import FormField from '../../components/ui/FormField';
import deliveryService from '../../services/deliveryService';
import { useRoutePrefix } from '../../hooks/useRoutePrefix';

const statusOptions = [
  { value: 'pending', label: 'Pending' },
  { value: 'assigned', label: 'Rider Assigned' },
  { value: 'picked_up', label: 'Picked Up' },
  { value: 'dispatched', label: 'Dispatched' },
  { value: 'in_transit', label: 'In Transit' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'failed', label: 'Failed Attempt' },
  { value: 'canceled', label: 'Canceled' },
];

const AddDelivery = () => {
  const { register, handleSubmit, formState: { errors } } = useForm();
  const navigate = useNavigate();
  const prefix = useRoutePrefix();
  const [loading, setLoading] = useState(false);

  const onSubmit = async (data) => {
    setLoading(true);
    try {
      await deliveryService.create(data);
      toast.success('Delivery added!');
      navigate(`${prefix}/deliveries`);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to add delivery');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fade-in-up">
      <div>
        <h1 className="text-2xl font-bold text-surface-800">Add Delivery</h1>
        <p className="text-surface-500 text-sm">Create a delivery record with rider and tracking details</p>
      </div>
      <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-6">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <div>
            <p className="text-sm font-semibold text-surface-700 mb-3">Order Details</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField label="Order ID" name="order" register={register} errors={errors} required placeholder="Order ObjectId" />
              <FormField label="Status" name="status" type="select" register={register} errors={errors} required options={statusOptions} />
              <FormField label="Estimated Delivery" name="estimatedDelivery" type="date" register={register} errors={errors} />
              <FormField label="Actual Delivery Date" name="deliveryDate" type="date" register={register} errors={errors} />
            </div>
          </div>

          <div>
            <p className="text-sm font-semibold text-surface-700 mb-3">Rider Details</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <FormField label="Rider Name" name="riderName" register={register} errors={errors} placeholder="Driver or rider name" />
              <FormField label="Rider Phone" name="riderPhone" register={register} errors={errors} placeholder="0300..." />
              <FormField label="Vehicle Number" name="vehicleNumber" register={register} errors={errors} placeholder="Vehicle number" />
            </div>
          </div>

          <div>
            <p className="text-sm font-semibold text-surface-700 mb-3">Customer Delivery Info</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField label="Customer Phone" name="phone" register={register} errors={errors} placeholder="Falls back to order phone" />
              <FormField label="Customer Email" name="email" type="email" register={register} errors={errors} placeholder="Falls back to order email" />
              <FormField className="sm:col-span-2" label="Delivery Address" name="address" type="textarea" rows={2} register={register} errors={errors} placeholder="Falls back to order address" />
            </div>
          </div>

          <div>
            <p className="text-sm font-semibold text-surface-700 mb-3">Tracking Notes</p>
            <div className="grid grid-cols-1 gap-4">
              <FormField label="Tracking Notes" name="trackingNotes" type="textarea" rows={3} register={register} errors={errors} placeholder="Short delivery update for internal tracking" />
              <FormField label="Issue Reason" name="failedReason" type="textarea" rows={2} register={register} errors={errors} placeholder="Required only when marking failed/canceled" />
            </div>
          </div>

          <div className="flex items-center gap-3 pt-4 border-t border-surface-200">
            <button type="submit" disabled={loading} className="px-6 py-2.5 bg-primary-600 text-white rounded-xl text-sm font-semibold hover:bg-primary-700 disabled:opacity-60">{loading ? 'Saving...' : 'Add Delivery'}</button>
            <button type="button" onClick={() => navigate(`${prefix}/deliveries`)} className="px-6 py-2.5 border border-surface-300 text-surface-600 rounded-xl text-sm font-medium hover:bg-surface-50">Cancel</button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddDelivery;

import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import FormField from '../../components/ui/FormField';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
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

const toDateInput = (value) => value?.slice(0, 10) || '';

const EditDelivery = () => {
  const { register, handleSubmit, formState: { errors }, reset } = useForm();
  const navigate = useNavigate();
  const prefix = useRoutePrefix();
  const { id } = useParams();
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      try {
        const delivery = await deliveryService.getById(id);
        reset({
          ...delivery,
          order: delivery.order?._id || delivery.order,
          deliveryDate: toDateInput(delivery.deliveryDate),
          estimatedDelivery: toDateInput(delivery.estimatedDelivery),
          riderName: delivery.riderName || delivery.deliveredBy || '',
        });
      } catch (error) {
        toast.error(error.response?.data?.message || 'Failed to load delivery');
        navigate(`${prefix}/deliveries`);
      } finally {
        setFetching(false);
      }
    };
    fetch();
  }, [id, reset, navigate, prefix]);

  const onSubmit = async (data) => {
    setLoading(true);
    try {
      await deliveryService.update(id, data);
      toast.success('Delivery updated!');
      navigate(`${prefix}/deliveries`);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update delivery');
    } finally {
      setLoading(false);
    }
  };

  if (fetching) return <LoadingSpinner fullPage />;

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fade-in-up">
      <div>
        <h1 className="text-2xl font-bold text-surface-800">Edit Delivery</h1>
        <p className="text-surface-500 text-sm">Update rider assignment, tracking status, and delivery notes</p>
      </div>
      <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-6">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <div>
            <p className="text-sm font-semibold text-surface-700 mb-3">Order Details</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField label="Order ID" name="order" register={register} errors={errors} disabled />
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
              <FormField label="Customer Phone" name="phone" register={register} errors={errors} />
              <FormField label="Customer Email" name="email" type="email" register={register} errors={errors} />
              <FormField className="sm:col-span-2" label="Delivery Address" name="address" type="textarea" rows={2} register={register} errors={errors} />
            </div>
          </div>

          <div>
            <p className="text-sm font-semibold text-surface-700 mb-3">Tracking Notes</p>
            <div className="grid grid-cols-1 gap-4">
              <FormField label="Tracking Notes" name="trackingNotes" type="textarea" rows={3} register={register} errors={errors} placeholder="Short delivery update for internal tracking" />
              <FormField label="Issue Reason" name="failedReason" type="textarea" rows={2} register={register} errors={errors} placeholder="Use when marking failed/canceled" />
            </div>
          </div>

          <div className="flex items-center gap-3 pt-4 border-t border-surface-200">
            <button type="submit" disabled={loading} className="px-6 py-2.5 bg-primary-600 text-white rounded-xl text-sm font-semibold hover:bg-primary-700 disabled:opacity-60">{loading ? 'Updating...' : 'Update Delivery'}</button>
            <button type="button" onClick={() => navigate(`${prefix}/deliveries`)} className="px-6 py-2.5 border border-surface-300 text-surface-600 rounded-xl text-sm font-medium hover:bg-surface-50">Cancel</button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditDelivery;

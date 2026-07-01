/**
 * Reviews - verified-purchase customer reviews.
 * Customers can review only products from delivered orders.
 */
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'react-toastify';
import ReviewCard, { StarRating } from '../../components/ui/ReviewCard';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import feedbackService from '../../services/feedbackService';
import { useAuth } from '../../hooks/useAuth';
import { useRoutePrefix } from '../../hooks/useRoutePrefix';
import { formatDate } from '../../utils/helpers';

const getId = (value) => String(value?._id || value || '');

const getOptionLabel = (option) => {
  const product = option.product;
  const orderNo = option.order?._id?.slice(-8);
  const orderedOn = option.order?.date ? formatDate(option.order.date) : '';
  return `${product?.name || option.purchasedItem?.name || 'Product'}${orderNo ? ` - Order #${orderNo}` : ''}${orderedOn ? ` (${orderedOn})` : ''}`;
};

const Reviews = () => {
  const { user, adminUser } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const prefix = useRoutePrefix();
  const isAdminRoute = prefix === '/admin';
  const isCustomerView = !isAdminRoute;
  const currentRole = isAdminRoute ? adminUser?.role : user?.role;
  const isAdmin = isAdminRoute && (currentRole === 'owner' || currentRole === 'manager');
  const [reviews, setReviews] = useState([]);
  const [reviewOptions, setReviewOptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingReview, setEditingReview] = useState(null);
  const [deleteId, setDeleteId] = useState(null);

  const [form, setForm] = useState({
    rating: 5,
    comment: '',
    product: '',
    order: '',
  });

  const unreviewedOptions = useMemo(
    () => reviewOptions.filter((option) => !option.existingReview),
    [reviewOptions]
  );

  const selectedOption = useMemo(
    () => reviewOptions.find((option) =>
      getId(option.product) === form.product && getId(option.order) === form.order
    ),
    [form.order, form.product, reviewOptions]
  );

  const loadData = async ({ applyRequestedProduct = false } = {}) => {
    const requestedProductId = searchParams.get('product') || '';
    const requestedOrderId = searchParams.get('order') || '';
    const openNewReview = searchParams.get('new') === '1';

    const reviewsRes = await feedbackService.getAll();
    setReviews(reviewsRes);

    if (!isCustomerView) return;

    const optionsRes = await feedbackService.getReviewableProducts();
    setReviewOptions(optionsRes);

    if (!applyRequestedProduct || !openNewReview) return;

    const matchedOption = optionsRes.find((option) =>
      getId(option.product) === requestedProductId &&
      (!requestedOrderId || getId(option.order) === requestedOrderId)
    ) || optionsRes.find((option) => getId(option.product) === requestedProductId);

    if (!matchedOption) {
      toast.info('You can review this product after it appears in your delivered orders.');
      setShowForm(false);
      setSearchParams({});
      return;
    }

    const existingId = getId(matchedOption.existingReview);
    const existingReview = reviewsRes.find((review) => getId(review) === existingId) || matchedOption.existingReview;

    if (existingReview) {
      setEditingReview(existingReview);
      setForm({
        rating: existingReview.rating || 5,
        comment: existingReview.comment || '',
        product: getId(matchedOption.product),
        order: getId(matchedOption.order),
      });
    } else {
      setEditingReview(null);
      setForm({
        rating: 5,
        comment: '',
        product: getId(matchedOption.product),
        order: getId(matchedOption.order),
      });
    }

    setShowForm(true);
  };

  useEffect(() => {
    let isMounted = true;

    const fetchData = async () => {
      try {
        await loadData({ applyRequestedProduct: true });
      } catch (err) {
        console.error('Reviews fetch error:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchData();

    return () => {
      isMounted = false;
    };
    // searchParams is intentionally included so product/order deep links open correctly.
  }, [isCustomerView, searchParams]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleStartReview = () => {
    if (unreviewedOptions.length === 0) {
      const message = reviewOptions.length > 0
        ? 'All delivered products already have reviews. You can edit your existing reviews below.'
        : 'Reviews unlock after an order is delivered.';
      toast.info(message);
      return;
    }

    const firstOption = unreviewedOptions[0];
    setEditingReview(null);
    setForm({
      rating: 5,
      comment: '',
      product: getId(firstOption.product),
      order: getId(firstOption.order),
    });
    setShowForm(true);
  };

  const handleProductChange = (value) => {
    const nextOption = reviewOptions.find((option) => `${getId(option.product)}:${getId(option.order)}` === value);
    if (!nextOption) return;

    const existingReview = nextOption.existingReview;
    setEditingReview(existingReview || null);
    setForm({
      rating: existingReview?.rating || 5,
      comment: existingReview?.comment || '',
      product: getId(nextOption.product),
      order: getId(nextOption.order),
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.product || !form.order) {
      toast.error('Please select a delivered product to review');
      return;
    }

    if (!form.comment.trim()) {
      toast.error('Please write a comment');
      return;
    }

    setSaving(true);
    try {
      const feedbackData = {
        rating: form.rating,
        comment: form.comment,
      };

      if (editingReview) {
        await feedbackService.update(editingReview._id, feedbackData);
        toast.success('Review updated');
      } else {
        await feedbackService.create({
          ...feedbackData,
          product: form.product,
          order: form.order,
        });
        toast.success('Review submitted');
      }

      await loadData();
      setForm({ rating: 5, comment: '', product: '', order: '' });
      setEditingReview(null);
      setShowForm(false);
      setSearchParams({});
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save review');
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (review) => {
    const reviewProductId = getId(review.product);
    const matchedOption = reviewOptions.find((option) => getId(option.product) === reviewProductId);

    setEditingReview(review);
    setForm({
      rating: review.rating,
      comment: review.comment || '',
      product: reviewProductId,
      order: getId(review.order) || getId(matchedOption?.order),
    });
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await feedbackService.delete(deleteId);
      await loadData();
      toast.success('Review deleted');
    } catch {
      toast.error('Failed to delete review');
    } finally {
      setDeleteId(null);
    }
  };

  const handleModerationToggle = async (review) => {
    try {
      const updated = await feedbackService.update(review._id, { isPublic: !review.isPublic });
      setReviews((prev) => prev.map((item) =>
        item._id === review._id ? { ...item, isPublic: updated.isPublic } : item
      ));
      toast.success(updated.isPublic ? 'Review is visible publicly' : 'Review hidden from public pages');
    } catch {
      toast.error('Failed to update review visibility');
    }
  };

  const handleCancel = () => {
    setShowForm(false);
    setEditingReview(null);
    setForm({ rating: 5, comment: '', product: '', order: '' });
    setSearchParams({});
  };

  const isOwnReview = (review) => isCustomerView && getId(review.user) === getId(user?._id);

  if (loading) return <LoadingSpinner fullPage />;

  const namedReviews = reviews.filter((review) => review.user?.name);
  const avgRating = namedReviews.length > 0
    ? (namedReviews.reduce((sum, review) => sum + review.rating, 0) / namedReviews.length).toFixed(1)
    : 0;
  const selectedValue = selectedOption ? `${getId(selectedOption.product)}:${getId(selectedOption.order)}` : '';

  return (
    <div className="max-w-5xl mx-auto pt-28 pb-12 px-4 sm:px-6 lg:px-8 space-y-6 animate-fade-in-up">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-surface-800">
            {isAdminRoute ? 'Customer Reviews' : 'Reviews & Feedback'}
          </h1>
          <p className="text-surface-500 text-sm">
            {isAdminRoute ? 'View customer feedback and verified product reviews' : 'Review products from your delivered orders'}
          </p>
        </div>
        {isCustomerView && (
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => (showForm ? handleCancel() : handleStartReview())}
            className="px-5 py-2.5 bg-gradient-to-r from-primary-600 to-emerald-600 text-white rounded-xl text-sm font-semibold shadow-md shadow-primary-500/20 hover:shadow-lg transition-all"
          >
            {showForm ? 'Cancel' : 'Write a Review'}
          </motion.button>
        )}
      </div>

      {isCustomerView && (
        <div className="bg-white rounded-xl border border-surface-200 p-4 shadow-sm">
          <p className="text-sm font-semibold text-surface-800">Verified purchase reviews only</p>
          <p className="text-xs text-surface-500 mt-1">
            Reviews are available after delivery. Each product can be reviewed once, then edited later if needed.
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-surface-200 p-5 text-center">
          <p className="text-3xl font-bold bg-gradient-to-r from-primary-600 to-emerald-600 bg-clip-text text-transparent">{avgRating}</p>
          <StarRating rating={Math.round(avgRating)} size="text-lg" />
          <p className="text-xs text-surface-400 mt-1">Average Rating</p>
        </div>
        <div className="bg-white rounded-xl border border-surface-200 p-5 text-center">
          <p className="text-3xl font-bold text-surface-800">{namedReviews.length}</p>
          <p className="text-xs text-surface-400 mt-1">Total Reviews</p>
        </div>
        <div className="bg-white rounded-xl border border-surface-200 p-5 text-center">
          <p className="text-3xl font-bold text-amber-500">{namedReviews.filter((review) => review.rating === 5).length}</p>
          <p className="text-xs text-surface-400 mt-1">5-Star Reviews</p>
        </div>
      </div>

      <AnimatePresence>
        {isCustomerView && showForm && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="bg-white rounded-2xl border border-surface-200 p-6"
          >
            <h3 className="text-lg font-bold text-surface-800 mb-4">
              {editingReview ? 'Edit Your Review' : 'Write Your Review'}
            </h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-surface-600 mb-1">Delivered Product</label>
                <select
                  value={selectedValue}
                  onChange={(e) => handleProductChange(e.target.value)}
                  disabled={!!editingReview}
                  className="w-full px-4 py-2.5 border border-surface-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-400 disabled:bg-surface-50 disabled:text-surface-500"
                >
                  <option value="">Select delivered product</option>
                  {reviewOptions.map((option) => {
                    const value = `${getId(option.product)}:${getId(option.order)}`;
                    return (
                      <option key={value} value={value}>
                        {getOptionLabel(option)}{option.existingReview ? ' - already reviewed' : ''}
                      </option>
                    );
                  })}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-surface-600 mb-2">Rating</label>
                <StarRating
                  rating={form.rating}
                  size="text-2xl"
                  interactive
                  onChange={(rating) => setForm({ ...form, rating })}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-surface-600 mb-1">Your Comment</label>
                <textarea
                  rows={4}
                  value={form.comment}
                  onChange={(e) => setForm({ ...form, comment: e.target.value })}
                  placeholder="Tell us about the product quality, freshness, and delivery experience..."
                  className="w-full px-4 py-2.5 border border-surface-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-400 resize-none"
                />
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2.5 bg-gradient-to-r from-primary-600 to-emerald-600 text-white rounded-xl font-semibold disabled:opacity-60"
                >
                  {saving ? 'Saving...' : editingReview ? 'Update Review' : 'Submit Review'}
                </button>
                <button
                  type="button"
                  onClick={handleCancel}
                  className="px-6 py-2.5 border border-surface-300 text-surface-600 rounded-xl font-medium hover:bg-surface-50"
                >
                  Cancel
                </button>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="space-y-3">
        {namedReviews.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-2xl border border-surface-200">
            <span className="text-5xl block mb-3">-</span>
            <h3 className="text-lg font-bold text-surface-700">No reviews yet</h3>
            <p className="text-surface-400 text-sm">Verified product reviews will appear here.</p>
          </div>
        ) : (
          namedReviews.map((review) => (
            <div key={review._id} className="relative">
              <ReviewCard review={review} />
              {(isOwnReview(review) || isAdmin) && (
                <div className="absolute top-4 right-4 flex items-center gap-2">
                  {isOwnReview(review) && (
                    <button
                      onClick={() => handleEdit(review)}
                      className="px-3 py-1.5 text-xs rounded-lg bg-accent-50 text-accent-600 hover:bg-accent-100 font-medium transition-colors"
                    >
                      Edit
                    </button>
                  )}
                  {isAdmin && (
                    <button
                      onClick={() => handleModerationToggle(review)}
                      className="px-3 py-1.5 text-xs rounded-lg bg-surface-100 text-surface-700 hover:bg-surface-200 font-medium transition-colors"
                    >
                      {review.isPublic ? 'Hide' : 'Show'}
                    </button>
                  )}
                  {(isOwnReview(review) || (isAdminRoute && currentRole === 'owner')) && (
                    <button
                      onClick={() => setDeleteId(review._id)}
                      className="px-3 py-1.5 text-xs rounded-lg bg-red-50 text-red-600 hover:bg-red-100 font-medium transition-colors"
                    >
                      Delete
                    </button>
                  )}
                </div>
              )}
            </div>
          ))
        )}
      </div>
      <ConfirmDialog
        isOpen={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={handleDelete}
        title="Delete Review?"
        message="This review will be permanently removed."
      />
    </div>
  );
};

export default Reviews;

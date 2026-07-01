/**
 * ReviewCard — Star display, user avatar, comment, date
 */
const StarRating = ({ rating, size = 'text-sm', interactive = false, onChange }) => {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type={interactive ? 'button' : undefined}
          onClick={() => interactive && onChange?.(star)}
          className={`${size} ${interactive ? 'cursor-pointer hover:scale-110 transition-transform' : 'cursor-default'} ${
            star <= rating ? 'text-amber-400' : 'text-surface-300'
          }`}
          disabled={!interactive}
        >
          ★
        </button>
      ))}
    </div>
  );
};

const ReviewCard = ({ review, compact = false }) => {
  const userName = review.user?.name || 'Anonymous';
  const initial = userName.charAt(0).toUpperCase();

  return (
    <div className={`bg-white rounded-xl border border-surface-200 p-5 hover:shadow-md transition-shadow ${compact ? 'p-4' : ''}`}>
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary-400 to-emerald-500 flex items-center justify-center text-white font-bold text-sm shrink-0 shadow-sm">
          {initial}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-bold text-surface-800 truncate">{userName}</p>
            <p className="text-[10px] text-surface-400 shrink-0">
              {new Date(review.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
            </p>
          </div>
          <StarRating rating={review.rating} />
          {(review.product || review.verifiedPurchase) && (
            <div className="flex flex-wrap items-center gap-2 mt-1">
              {review.product && (
                <p className="text-[10px] text-primary-600 font-medium">
                  {review.product?.name || 'Product'}
                </p>
              )}
              {review.verifiedPurchase && (
                <span className="inline-flex px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-100 text-[10px] font-bold">
                  Verified Purchase
                </span>
              )}
            </div>
          )}
          {review.comment && (
            <p className={`text-sm text-surface-600 mt-2 leading-relaxed ${compact ? 'line-clamp-2' : ''}`}>
              {review.comment}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export { StarRating };
export default ReviewCard;

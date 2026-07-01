/**
 * StarRating — Reusable star rating display with optional review count
 */
const StarRating = ({ rating, count, size = 'text-sm' }) => (
  <div className="flex items-center gap-1">
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((s) => (
        <span
          key={s}
          className={`${size} ${s <= Math.round(rating) ? 'text-amber-400' : 'text-surface-200'}`}
        >
          ★
        </span>
      ))}
    </div>
    {rating > 0 && (
      <span className="text-xs text-surface-400 ml-0.5">
        ({rating.toFixed(1)})
      </span>
    )}
    {count > 0 && (
      <span className="text-xs text-surface-400">
        · {count} review{count !== 1 ? 's' : ''}
      </span>
    )}
  </div>
);

export default StarRating;

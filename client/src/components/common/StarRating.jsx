import { Star } from 'lucide-react';

export default function StarRating({ rating = 0, size = 'sm', showCount = false, count = 0 }) {
  const sizes = { sm: 'w-3.5 h-3.5', md: 'w-4 h-4', lg: 'w-5 h-5' };
  const iconSize = sizes[size] || sizes.sm;

  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = rating >= star;
        const half = !filled && rating >= star - 0.5;
        return (
          <Star
            key={star}
            className={`${iconSize} ${filled || half ? 'star-filled' : 'star-empty'}`}
            style={{ opacity: half ? 0.6 : 1 }}
          />
        );
      })}
      {showCount && (
        <span className="text-xs text-gray-500 ml-1">({count.toLocaleString()})</span>
      )}
    </div>
  );
}

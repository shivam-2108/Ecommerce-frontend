import { useState } from "react";
import { Star } from "lucide-react";

export default function StarRating({
  rating = 0,
  numReviews,
  interactive = false,
  onChange,
  size = "sm",
}) {
  const [hovered, setHovered] = useState(0);
  const iconSize =
    size === "lg" ? "w-6 h-6" : size === "md" ? "w-4 h-4" : "w-3.5 h-3.5";

  const activeRating = interactive && hovered > 0 ? hovered : rating;

  return (
    <div className="inline-flex items-center gap-1.5">
      <div
        className="flex items-center gap-0.5"
        onMouseLeave={() => interactive && setHovered(0)}
      >
        {[1, 2, 3, 4, 5].map((star) => {
          const filled = interactive
            ? star <= activeRating
            : star <= Math.round(rating);
          if (interactive) {
            return (
              <button
                key={star}
                type="button"
                onMouseEnter={() => setHovered(star)}
                onClick={() => onChange?.(star)}
                className="p-0.5 cursor-pointer focus:outline-none transition-transform hover:scale-115"
                aria-label={`Rate ${star} stars`}
              >
                <Star
                  className={`${iconSize} ${
                    filled
                      ? "fill-amber-400 text-amber-400"
                      : "text-stone-300"
                  }`}
                />
              </button>
            );
          }
          return (
            <Star
              key={star}
              className={`${iconSize} ${
                filled ? "fill-amber-400 text-amber-400" : "text-stone-300"
              }`}
            />
          );
        })}
      </div>
      {numReviews !== undefined && (
        <span className="text-xs text-slate-500 font-medium">
          ({numReviews})
        </span>
      )}
    </div>
  );
}

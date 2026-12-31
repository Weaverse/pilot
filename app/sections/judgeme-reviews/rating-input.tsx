import { useTranslation } from "@weaverse/hydrogen/react-router";
import { useState } from "react";
import { Icon } from "~/components/icon";
import { cn } from "~/utils/cn";

interface RatingInputProps {
  label: string;
  required?: boolean;
  name?: string;
  rating: number;
  onRatingChange: (rating: number) => void;
}

export function RatingInput({
  label,
  required,
  name = "rating",
  rating,
  onRatingChange,
}: RatingInputProps) {
  const { t } = useTranslation();
  const [hoverRating, setHoverRating] = useState(0);

  return (
    <div className="space-y-2">
      <label
        htmlFor="judgeme-rating"
        className="block text-sm font-medium text-gray-700"
      >
        {label}
        {required && <span className="ml-1 text-red-500">*</span>}
      </label>
      <input id="judgeme-rating" type="hidden" name={name} value={rating} />
      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((value) => (
          <button
            key={value}
            type="button"
            id={`judgeme-rating-${value}`}
            onClick={() => onRatingChange(value)}
            onMouseEnter={() => setHoverRating(value)}
            onMouseLeave={() => setHoverRating(0)}
            className={cn(
              "p-1 transition-all duration-200",
              value <= (hoverRating || rating)
                ? "scale-110 text-(--color-product-reviews)"
                : "text-gray-300 hover:scale-105 hover:text-(--color-product-reviews)",
            )}
            aria-label={t(
              value === 1 ? "review.rateOneStar" : "review.rateStars",
              { count: value },
            )}
            aria-pressed={value === rating}
          >
            <Icon
              name={value <= (hoverRating || rating) ? "star-fill" : "star"}
              className="h-8 w-8"
            />
          </button>
        ))}
      </div>
    </div>
  );
}

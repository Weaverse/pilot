import { useTranslation } from "@weaverse/hydrogen/react-router";
import type React from "react";
import { useRef, useState } from "react";
import { useLoaderData } from "react-router";
import { Button } from "~/components/button";
import { Icon } from "~/components/icon";
import { usePrefixPathWithLocale } from "~/hooks/use-prefix-path-with-locale";
import type { loader as productRouteLoader } from "~/routes/products/product";
import { cn } from "~/utils/cn";
import { RatingInput } from "./rating-input";

type FormState = "idle" | "submitting" | "success" | "error";

interface ReviewFormProps extends React.HTMLAttributes<HTMLDivElement> {
  showForm: boolean;
  setShowForm: React.Dispatch<React.SetStateAction<boolean>>;
}

export function ReviewForm({
  showForm,
  setShowForm,
  className,
}: ReviewFormProps) {
  const { t } = useTranslation();
  const { product } = useLoaderData<typeof productRouteLoader>();
  const [rating, setRating] = useState(0);
  const [formState, setFormState] = useState<FormState>("idle");
  const formRef = useRef<HTMLFormElement>(null);
  const submitReviewAPI = usePrefixPathWithLocale(
    `/api/product/${product?.handle || ""}/reviews`,
  );

  function resetForm() {
    setRating(0);
    setFormState("idle");
    formRef.current?.reset();
  }

  async function handleSubmit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault();

    if (!product?.handle) {
      setFormState("error");
      return;
    }

    // Check if rating is selected first
    if (rating === 0) {
      alert(t("review.selectRating"));
      return;
    }

    // Use native form validation for other fields
    if (!ev.currentTarget.checkValidity()) {
      return;
    }

    setFormState("submitting");
    fetch(submitReviewAPI, {
      method: "POST",
      body: new FormData(ev.currentTarget),
    })
      .then((res) => {
        if (!res.ok) {
          throw new Error("Response not ok");
        }
        return res.json() as Promise<{ review: unknown } | null>;
      })
      .then((data) => {
        if (data?.review) {
          setFormState("success");
        } else {
          throw new Error("Review submission failed");
        }
      })
      .catch((err) => {
        console.error("Error submitting review:", err);
        setFormState("error");
      });
  }

  return (
    <div
      className={cn(
        "w-full space-y-6 rounded-2xl border border-gray-200 p-6 shadow transition-all duration-200 md:p-8",
        showForm ? "block" : "hidden",
        className,
      )}
    >
      <div
        className={cn(
          "space-y-4 py-4 text-center",
          formState === "success" ? "block" : "hidden",
        )}
        role="alert"
        aria-live="polite"
      >
        <div className="mb-4 inline-flex h-16 w-16 items-center justify-center rounded-full bg-green-100">
          <Icon name="check" className="h-8 w-8 text-green-600" />
        </div>
        <h3 className="mb-2 text-xl font-semibold text-green-900">
          {t("review.successTitle")}
        </h3>
        <p className="text-gray-600">{t("review.successMessage")}</p>
        <Button type="button" onClick={resetForm} className="mt-4">
          {t("review.writeAnother")}
        </Button>
      </div>
      <div
        className={cn(
          "space-y-4 py-4 text-center",
          formState === "error" ? "block" : "hidden",
        )}
        role="alert"
        aria-live="polite"
      >
        <div className="mb-4 inline-flex h-16 w-16 items-center justify-center rounded-full bg-red-100">
          <Icon name="warning-circle" className="h-8 w-8 text-red-600" />
        </div>
        <h3 className="mb-2 text-xl font-semibold text-red-900">
          {t("review.errorTitle")}
        </h3>
        <p className="text-gray-600">{t("review.errorMessage")}</p>
        <Button
          type="button"
          onClick={() => setFormState("idle")}
          className="mt-4"
        >
          {t("review.tryAgain")}
        </Button>
      </div>
      <form
        ref={formRef}
        id="judgeme-review-form"
        onSubmit={handleSubmit}
        className={cn(
          "space-y-6",
          formState === "idle" || formState === "submitting"
            ? "block"
            : "hidden",
        )}
      >
        <div className="space-y-2">
          <h2 className="text-center text-2xl font-bold text-gray-900">
            {t("review.writeYourReview")}
          </h2>
          <p className="text-center text-gray-600">
            {t("review.shareExperience")}
          </p>
        </div>

        {/* Hidden product ID input */}
        {product?.id && (
          <input
            type="hidden"
            name="id"
            value={Number(product.id.split("/").pop())}
          />
        )}

        {/* Rating */}
        <RatingInput
          label={t("review.rating")}
          required
          name="rating"
          rating={rating}
          onRatingChange={setRating}
        />

        {/* Name */}
        <div className="space-y-2">
          <label
            htmlFor="judgeme-reviewer-name"
            className="block text-sm font-medium text-gray-700"
          >
            {t("review.yourName")}
            <span className="ml-1 text-red-500">*</span>
          </label>
          <input
            type="text"
            name="name"
            id="judgeme-reviewer-name"
            defaultValue=""
            placeholder={t("review.enterName")}
            required
            className="w-full border border-gray-300 px-4 py-3 text-gray-900 focus:border-gray-500 focus:ring-1 focus:ring-gray-500 focus:outline-none"
          />
        </div>

        {/* Email */}
        <div className="space-y-2">
          <label
            htmlFor="judgeme-reviewer-email"
            className="block text-sm font-medium text-gray-700"
          >
            {t("review.emailAddress")}
            <span className="ml-1 text-red-500">*</span>
          </label>
          <input
            type="email"
            name="email"
            id="judgeme-reviewer-email"
            defaultValue=""
            placeholder={t("review.enterEmail")}
            required
            className="w-full border border-gray-300 px-4 py-3 text-gray-900 focus:border-gray-500 focus:ring-1 focus:ring-gray-500 focus:outline-none"
          />
        </div>

        {/* Review Title */}
        <div className="space-y-2">
          <label
            htmlFor="judgeme-review-title"
            className="block text-sm font-medium text-gray-700"
          >
            {t("review.reviewTitle")}
          </label>
          <input
            type="text"
            name="title"
            id="judgeme-review-title"
            defaultValue=""
            placeholder={t("review.giveTitle")}
            className="w-full border border-gray-300 px-4 py-3 text-gray-900 focus:border-gray-500 focus:ring-1 focus:ring-gray-500 focus:outline-none"
          />
        </div>

        {/* Review Body */}
        <div className="space-y-2">
          <label
            htmlFor="judgeme-review-body"
            className="block text-sm font-medium text-gray-700"
          >
            {t("review.yourReview")}
            <span className="ml-1 text-red-500">*</span>
          </label>
          <textarea
            name="body"
            id="judgeme-review-body"
            defaultValue=""
            required
            placeholder={t("review.shareExperienceProduct")}
            rows={5}
            className="w-full border border-gray-300 px-4 py-3 text-gray-900 focus:border-gray-500 focus:ring-1 focus:ring-gray-500 focus:outline-none"
          />
        </div>

        {/* Submit Button */}
        <div className="flex justify-end gap-4">
          <Button
            variant="outline"
            type="button"
            onClick={() => setShowForm(false)}
          >
            {t("review.cancel")}
          </Button>
          <Button type="submit" disabled={formState === "submitting"}>
            {formState === "submitting"
              ? t("review.submitting")
              : t("review.submit")}
          </Button>
        </div>
      </form>
    </div>
  );
}

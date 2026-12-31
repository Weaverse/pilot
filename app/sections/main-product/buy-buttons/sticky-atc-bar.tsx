import * as Dialog from "@radix-ui/react-dialog";
import * as VisuallyHidden from "@radix-ui/react-visually-hidden";
import { useTranslation } from "@weaverse/hydrogen/react-router";
import { useEffect, useState } from "react";
import { useLoaderData } from "react-router";
import { Image } from "~/components/image";
import { AddToCartButton } from "~/components/product/add-to-cart-button";
import { useSelectedVariant } from "~/components/product/product-form";
import { VariantPrices } from "~/components/product/variant-prices";
import type { loader as productRouteLoader } from "~/routes/products/product";
import { cn } from "~/utils/cn";
import { hasOnlyDefaultVariant } from "~/utils/product";
import { useProductQuantity } from "../product-quantity-selector";
import { useATCVisibilityStore } from "./store";

interface StickyATCBarProps {
  addToCartText?: string;
  addBundleToCartText?: string;
  barWidth?: "full" | "narrow";
  showImage?: boolean;
}

// Mobile breakpoint (matches Tailwind's md breakpoint)
const MOBILE_BREAKPOINT = 768;

/**
 * Keeps `--sticky-atc-height` on `<html>` equal to the bar's height, which grows
 * when a long title or variant wraps. `app/styles/app.css` places the chat
 * button above the bar with it.
 */
function trackBarHeight(bar: HTMLDivElement) {
  const { style } = document.documentElement;
  const observer = new ResizeObserver(() => {
    style.setProperty("--sticky-atc-height", `${bar.offsetHeight}px`);
  });
  observer.observe(bar, { box: "border-box" });
  return () => {
    observer.disconnect();
    style.removeProperty("--sticky-atc-height");
  };
}

export function StickyATCBar({
  addToCartText = "Add to cart",
  addBundleToCartText = "Add bundle to cart",
  barWidth = "narrow",
  showImage = true,
}: StickyATCBarProps) {
  const { t } = useTranslation();
  const { product } = useLoaderData<typeof productRouteLoader>();
  const { quantity } = useProductQuantity(product?.id);
  const { inView, scrolledPast } = useATCVisibilityStore();
  const [isMobile, setIsMobile] = useState(false);
  const [footerInView, setFooterInView] = useState(false);

  // Track screen size
  useEffect(() => {
    function handleResize() {
      setIsMobile(window.innerWidth < MOBILE_BREAKPOINT);
    }

    window.addEventListener("resize", handleResize);
    handleResize();

    return () => {
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  // Hide sticky bar when footer is visible
  useEffect(() => {
    let footer = document.querySelector("footer");
    if (!footer) {
      return;
    }

    let observer = new IntersectionObserver(
      ([entry]) => setFooterInView(entry.isIntersecting),
      { threshold: 0 },
    );
    observer.observe(footer);

    return () => observer.disconnect();
  }, []);

  const selectedVariant = useSelectedVariant(product);

  if (!selectedVariant) {
    return null;
  }

  const isBundle = Boolean(product.isBundle?.requiresComponents);
  const variantImage =
    selectedVariant.image || product.media?.nodes?.[0]?.previewImage;
  let show =
    !inView &&
    !footerInView &&
    (!isMobile || scrolledPast) &&
    selectedVariant.availableForSale;

  let hasMultipleVariants = !hasOnlyDefaultVariant(
    product.options,
    product.selectedOrFirstAvailableVariant?.title,
  );

  let selectedLabel = selectedVariant.selectedOptions
    .map((o) => o.value)
    .join(" / ");

  function handleBarClick(e: React.MouseEvent<HTMLDivElement>) {
    let target = e.target as HTMLElement;
    if (target.closest("button, a")) {
      return;
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <Dialog.Root open={show} modal={false}>
      <Dialog.Portal forceMount>
        <Dialog.Content
          forceMount
          ref={trackBarHeight}
          data-sticky-atc
          onInteractOutside={(e) => e.preventDefault()}
          onCloseAutoFocus={(e) => e.preventDefault()}
          className={cn(
            "fixed right-0 bottom-0 left-0 z-9",
            "flex justify-center",
            "transition-transform duration-500 ease-in-out",
            "data-[state=closed]:translate-y-[200%] data-[state=open]:translate-y-0",
            "data-[state=closed]:pointer-events-none",
            barWidth === "narrow" ? "sm:px-3 sm:pb-3" : "",
          )}
          aria-describedby={undefined}
        >
          <VisuallyHidden.Root asChild>
            <Dialog.Title>{t("accessibility.stickyAddToCart")}</Dialog.Title>
          </VisuallyHidden.Root>
          <div
            onClick={handleBarClick}
            className={cn(
              "w-full cursor-pointer",
              "bg-background border-t border-gray-200 shadow-[0_-6px_20px_rgba(0,0,0,0.15)] sm:border",
              "items-center justify-between gap-30 space-y-2 p-3 sm:space-y-0 md:flex",
              barWidth === "narrow" ? "sm:w-fit sm:rounded-md" : "",
            )}
          >
            <div className="flex min-w-0 items-center gap-3">
              {showImage && variantImage && (
                <Image
                  data={variantImage}
                  width={200}
                  height={200}
                  className="hidden size-15 shrink-0 rounded-md object-cover sm:block"
                  sizes="auto"
                />
              )}
              <div className="flex min-w-0 flex-wrap gap-2 text-lg sm:block md:text-base">
                <p className="truncate font-medium">{product.title}</p>
                <span className="text-body-subtle sm:hidden">·</span>
                <div className="flex items-center gap-2">
                  <VariantPrices variant={selectedVariant} />
                  {hasMultipleVariants && (
                    <>
                      <span className="text-body-subtle">·</span>
                      <span className="text-body-subtle">{selectedLabel}</span>
                    </>
                  )}
                </div>
              </div>
            </div>
            <div className="shrink-0">
              <AddToCartButton
                product={product}
                quantity={quantity}
                className="px-3 whitespace-nowrap md:px-16"
              >
                {isBundle ? addBundleToCartText : addToCartText}
              </AddToCartButton>
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

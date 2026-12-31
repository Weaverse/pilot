import * as Dialog from "@radix-ui/react-dialog";
import * as VisuallyHidden from "@radix-ui/react-visually-hidden";
import { ProductView } from "@shopify/hydrogen/react";
import {
  IMAGES_PLACEHOLDERS,
  useThemeSettings,
  useTranslation,
} from "@weaverse/hydrogen/react-router";
import clsx from "clsx";
import { useEffect, useState } from "react";
import { useFetcher } from "react-router";
import { Button } from "~/components/button";
import { Icon } from "~/components/icon";
import { Link } from "~/components/link";
import { AddToCartButton } from "~/components/product/add-to-cart-button";
import { ProductBadges } from "~/components/product/badges";
import { ProductShopPayButton } from "~/components/product/shop-pay-button";
import {
  type ProductFormData,
  ProductProvider,
  useSelectedVariant,
} from "~/components/product/product-form";
import { Quantity } from "~/components/product/quantity";
import { VariantPrices } from "~/components/product/variant-prices";
import { VariantSelector } from "~/components/product/variant-selector";
import { ProductMedia } from "~/components/product-media";
import { ShopifyInboxOverlayGuard } from "~/components/shopify-inbox";
import { Skeleton } from "~/components/skeleton";
import { usePrefixPathWithLocale } from "~/hooks/use-prefix-path-with-locale";
import type { ProductVariantFragment } from "~/graphql/fragments";
import type { loader as productApiLoader } from "~/routes/api/product";
import JudgemeStarsRating from "~/sections/main-product/judgeme-stars-rating";
import type { ThemeSettings } from "~/types/weaverse";
import { withTrackingParams } from "~/utils/search-tracking";

interface QuickViewData {
  product: ProductFormData;
  variants: ProductVariantFragment[];
}

interface QuickShopProps {
  data: QuickViewData;
  panelType?: "modal" | "drawer";
  trackingParameters?: string | null;
}

/**
 * Quick shop has its own product form: it selects in place (the page URL is
 * not the product's) and resolves every combination locally, because the API
 * route loads all of the product's variants.
 */
export function QuickShop({
  data,
  panelType = "modal",
  trackingParameters,
}: QuickShopProps) {
  const { product, variants } = data;
  return (
    <ProductProvider
      product={{
        ...product,
        adjacentVariants: variants.length ? variants : product.adjacentVariants,
      }}
    >
      <QuickShopContent
        product={product}
        panelType={panelType}
        trackingParameters={trackingParameters}
      />
      {/* Sends `shopify:product:view` each time the quick view opens: Radix
          mounts the content on open, and isn't a native `<dialog>`, so the
          element sends on connect instead of the `dialog` trigger. */}
      <ProductView product={product} context="dialog" trigger="connect" />
    </ProductProvider>
  );
}

function QuickShopContent({
  product,
  panelType,
  trackingParameters,
}: {
  product: ProductFormData;
  panelType: "modal" | "drawer";
  trackingParameters?: string | null;
}) {
  const { t } = useTranslation();
  const [quantity, setQuantity] = useState<number>(1);
  const selectedVariant = useSelectedVariant(product);

  const {
    quickShopGroupMediaByVariant,
    quickShopGroupByOption,
    pcardImageRatio,
  } = useThemeSettings<ThemeSettings>();

  let hasMedia = product?.media.nodes?.length > 0;
  let media = hasMedia
    ? product.media.nodes
    : [
        {
          __typename: "MediaImage" as const,
          mediaContentType: "IMAGE" as const,
          alt: product?.title || "Product placeholder",
          previewImage: {
            id: "placeholder",
            url: IMAGES_PLACEHOLDERS.product_1,
            altText: product?.title || "Product placeholder",
            width: 1000,
            height: 1000,
          },
          id: "placeholder",
          image: {
            id: "placeholder",
            url: IMAGES_PLACEHOLDERS.product_1,
            altText: product?.title || "Product placeholder",
            width: 1000,
            height: 1000,
          },
        },
      ];

  return (
    <div className="bg-background">
      <div
        className={clsx(
          "grid grid-cols-1 items-start gap-5",
          panelType === "modal" ? "lg:grid-cols-2" : "grid-cols-1",
        )}
      >
        <div className="relative min-w-0">
          <ProductMedia
            mediaLayout="slider"
            media={media}
            selectedVariant={selectedVariant}
            showThumbnails={false}
            groupMediaByVariant={quickShopGroupMediaByVariant}
            groupByOption={quickShopGroupByOption}
            product={product}
            imageAspectRatio={pcardImageRatio}
            autoHeight={false}
          />
          <ProductBadges
            product={product}
            selectedVariant={selectedVariant}
            className="absolute top-4 left-4 z-10"
          />
        </div>
        <div
          className={clsx(
            "flex flex-col justify-start gap-5",
            panelType === "drawer" ? "px-5 pb-5" : "py-6 pr-5",
          )}
        >
          <div className="space-y-4">
            <div className="flex flex-col gap-2">
              <h5>{product.title}</h5>
            </div>
            <VariantPrices variant={selectedVariant} />
            <JudgemeStarsRating
              productHandle={product.handle}
              ratingText={t("review.ratingSummary")}
              noReviewsText={t("review.noReviews")}
              errorText=""
            />
            {product.summary && (
              <p className="leading-relaxed">{product.summary}</p>
            )}
            <VariantSelector product={product} />
          </div>
          <Quantity value={quantity} onChange={setQuantity} />
          {/*
            This dialog deliberately stays open through the add: the cart
            drawer's portal mounts after it, so at equal z-index the drawer
            paints on top, and closing the drawer returns the shopper here to
            add another variant. Closing it on the click would unmount the form
            before the browser's default submit action — no request at all.
          */}
          <AddToCartButton
            product={product}
            quantity={quantity}
            data-test="add-to-cart"
            className="w-full uppercase"
          >
            {t(
              selectedVariant?.availableForSale
                ? "product.addToCart"
                : "product.soldOut",
            )}
          </AddToCartButton>
          {selectedVariant?.availableForSale && (
            <ProductShopPayButton
              product={product}
              width="100%"
              variants={[{ id: selectedVariant.id, quantity }]}
              className="-mt-2"
            />
          )}
          <Link
            to={`/products/${product.handle}${withTrackingParams(trackingParameters)}`}
            prefetch="intent"
            variant="underline"
            className="w-fit"
          >
            {t("product.viewFullDetails")}
          </Link>
        </div>
      </div>
    </div>
  );
}

interface QuickShopTriggerProps {
  productHandle: string;
  showOnHover?: boolean;
  buttonType?: "icon" | "text";
  panelType?: "modal" | "drawer";
  /** From a `search` result: the link to the product page carries them. */
  trackingParameters?: string | null;
}

export function QuickShopTrigger({
  productHandle,
  showOnHover = true,
  buttonType = "icon",
  panelType = "modal",
  trackingParameters,
}: QuickShopTriggerProps) {
  const { t } = useTranslation();
  const label = t("product.quickShop");
  const [open, setOpen] = useState(false);
  const { load, data } = useFetcher<typeof productApiLoader>();
  // The market lives in the URL, and an absolute `/api/...` carries none of
  // it: the API route would resolve the default market and answer with its
  // copy, pricing and availability inside a localized page.
  const productApiPath = usePrefixPathWithLocale(
    `/api/product/${productHandle}`,
  );

  // Load product data when opening the dialog.
  useEffect(() => {
    if (open && !data) {
      load(productApiPath);
    }
    // oxlint-disable-next-line react/exhaustive-deps -- open and state are intentionally excluded
  }, [open]);

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <Button
          animate={false}
          variant="secondary"
          className={clsx(
            "group/quick-shop absolute bottom-4 h-10.5 p-3 leading-4",
            buttonType === "icon"
              ? "right-4 rounded-xl shadow-xl"
              : "inset-x-4 shadow-xs",
            showOnHover &&
              "opacity-0 transition-opacity group-hover:opacity-100",
          )}
        >
          {buttonType === "icon" ? (
            <>
              <Icon name="handbag-simple" size={16} className="h-4 w-4" />
              {/* `0fr` to `1fr` opens to the width of the word, whose length
                  depends on the language. */}
              <span className="grid grid-cols-[0fr] text-base transition-all group-hover/quick-shop:grid-cols-[1fr]">
                <span className="overflow-hidden whitespace-nowrap">
                  <span className="pl-2">{t("product.add")}</span>
                </span>
              </span>
            </>
          ) : (
            <span className="px-2">{label}</span>
          )}
        </Button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="data-[state=open]:animate-fade-in fixed inset-0 z-10 bg-gray-900/50" />
        <Dialog.Content
          onCloseAutoFocus={(e) => e.preventDefault()}
          className={clsx(
            "quick-shop-dialog-content",
            "fixed inset-0 z-10 flex items-center overflow-x-hidden",
            "backdrop-blur-xs",
            "[--slide-up-from:20px]",
            "data-[state=open]:animate-slide-up",
            panelType !== "drawer" && "px-4",
          )}
          onClick={(e) => {
            const target = e.target as HTMLElement;
            if (target.classList.contains("quick-shop-dialog-content")) {
              setOpen(false);
            }
          }}
          aria-describedby={undefined}
        >
          <ShopifyInboxOverlayGuard />
          <div
            style={{ maxHeight: "90vh" }}
            className={clsx(
              "relative h-auto w-full overflow-hidden",
              "animate-slide-up rounded-lg bg-white shadow-sm",
              panelType === "drawer"
                ? "mr-0 ml-auto min-h-screen max-w-md"
                : "mx-auto max-w-(--breakpoint-xl)",
            )}
          >
            {panelType !== "drawer" && (
              <Dialog.Close asChild>
                <Button
                  className="absolute top-3 right-3 z-20 rounded-full p-2"
                  aria-label={t("accessibility.close")}
                  variant="secondary"
                >
                  <Icon name="x" size={18} />
                </Button>
              </Dialog.Close>
            )}
            <VisuallyHidden.Root asChild>
              <Dialog.Title>{t("accessibility.quickShopModal")}</Dialog.Title>
            </VisuallyHidden.Root>
            {data?.product ? (
              <QuickShop
                data={{ product: data.product, variants: data.variants }}
                panelType={panelType}
                trackingParameters={trackingParameters}
              />
            ) : (
              <div
                className={clsx(
                  "grid grid-cols-1 items-start gap-5",
                  panelType === "modal" ? "lg:grid-cols-2" : "grid-cols-1",
                )}
              >
                <Skeleton className="flex h-183 items-center justify-center">
                  <Icon name="image" className="text-body-subtle h-16 w-16" />
                </Skeleton>
                <div className="flex flex-col justify-start gap-5 py-6 pr-5">
                  <div className="flex gap-2">
                    <Skeleton className="h-5 w-16" />
                    <Skeleton className="h-5 w-16" />
                    <Skeleton className="h-5 w-16" />
                  </div>
                  <Skeleton className="h-12 w-full" />
                  <Skeleton className="h-6 w-1/3" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="flex h-10 w-1/2 items-center justify-center">
                    <Icon
                      name="shopping-cart"
                      className="text-body-subtle h-5 w-5"
                    />
                  </Skeleton>
                </div>
              </div>
            )}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

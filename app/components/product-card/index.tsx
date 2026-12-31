import { ProductView } from "@shopify/hydrogen/react";
import type { MoneyV2 } from "@shopify/hydrogen/storefront-api-types";
import {
  IMAGES_PLACEHOLDERS,
  useThemeSettings,
  useTranslation,
} from "@weaverse/hydrogen/react-router";
import clsx from "clsx";
import { useState } from "react";
import { useViewTransitionState } from "react-router";
import { Image } from "~/components/image";
import { Link } from "~/components/link";
import { Money } from "~/components/money";
import { useClaimImageExpandForCard } from "~/components/product-media/image-expand";
import {
  type BadgeStyleSettings,
  BestSellerBadge,
  BundleBadge,
  NewBadge,
  SaleBadge,
  SoldOutBadge,
} from "~/components/product/badges";
import { VariantPrices } from "~/components/product/variant-prices";
import { RevealUnderline } from "~/components/reveal-underline";
import { Spinner } from "~/components/spinner";
import type {
  ProductCardFragment,
  ProductVariantFragment,
} from "~/graphql/fragments";
import { usePrefixPathWithLocale } from "~/hooks/use-prefix-path-with-locale";
import JudgemeStarsRating from "~/sections/main-product/judgeme-stars-rating";
import type { ThemeSettings } from "~/types/weaverse";
import { calculateAspectRatio } from "~/utils/image";
import { withTrackingParams } from "~/utils/search-tracking";
import { ProductCardOptions } from "./product-card-options";
import { QuickShopTrigger } from "./quick-shop";

/** Where a card shows, for its `shopify:product:view` Standard Event. */
export type ProductCardViewContext = "collection" | "search" | "recommendation";

export function ProductCard({
  product,
  className,
  aboveTheFold,
  viewContext = "recommendation",
  trackingParameters,
}: {
  product: ProductCardFragment;
  className?: string;
  aboveTheFold?: boolean;
  viewContext?: ProductCardViewContext;
  /** From a `search` result: the card's links carry them. */
  trackingParameters?: string | null;
}) {
  let {
    pcardBackgroundColor,
    pcardShowImageOnHover,
    pcardImageRatio,
    pcardTitlePricesAlignment,
    pcardAlignment,
    pcardShowVendor,
    pcardShowReviews,
    pcardShowLowestPrice,
    pcardShowSalePrice,
    pcardEnableQuickShop,
    pcardShowQuickShopOnHover,
    pcardQuickShopButtonType,
    pcardQuickShopPanelType,
    pcardShowSaleBadge,
    pcardShowBundleBadge,
    pcardShowBestSellerBadge,
    pcardShowNewBadge,
    pcardShowOutOfStockBadge,
    colorText,
    colorTextInverse,
    badgeTextTransform,
    newBadgeColor,
    newBadgeDaysOld,
    bestSellerBadgeColor,
    soldOutBadgeColor,
    bundleBadgeColor,
    saleBadgeColor,
  } = useThemeSettings<ThemeSettings>();

  let badgeStyle: BadgeStyleSettings = {
    colorText,
    colorTextInverse,
    badgeTextTransform,
  };

  const [selectedVariant, setSelectedVariant] =
    useState<ProductVariantFragment | null>(null);
  const [isImageLoading, setIsImageLoading] = useState(false);
  // Only the clicked card may own the shared view-transition-name: other cards
  // for the same product (e.g. related products on the PDP) would duplicate it.
  const [isClicked, setIsClicked] = useState(false);
  const productPageHref = usePrefixPathWithLocale(
    `/products/${product.handle}`,
  );
  const isTransitioning = useViewTransitionState(productPageHref);
  const { t } = useTranslation();
  const claimImageExpand = useClaimImageExpandForCard();

  const { images, badges, priceRange } = product;
  const { minVariantPrice, maxVariantPrice } = priceRange;

  const firstVariant = product.selectedOrFirstAvailableVariant;
  const params = new URLSearchParams(
    ((selectedVariant || firstVariant)?.selectedOptions || []).map(
      ({ name, value }) => [name, value],
    ),
  );

  const productHref = `/products/${product.handle}${withTrackingParams(trackingParameters, params.toString())}`;

  const isVertical = pcardTitlePricesAlignment === "vertical";
  const isBestSellerProduct = badges
    .filter(Boolean)
    .some(({ key, value }) => key === "best_seller" && value === "true");
  const isBundle = Boolean(product?.isBundle?.requiresComponents);

  let [image, secondImage] = images.nodes;
  if (selectedVariant?.image) {
    image = selectedVariant.image;
    const imageUrl = image.url;
    const imageIndex = images.nodes.findIndex(({ url }) => url === imageUrl);
    if (imageIndex > 0 && imageIndex < images.nodes.length - 1) {
      secondImage = images.nodes[imageIndex + 1];
    }
  }

  // Use placeholder if no image exists
  if (!image) {
    image = {
      id: "placeholder",
      url: IMAGES_PLACEHOLDERS.image,
      altText: t("product.pictureOf", { name: product.title }),
      width: 800,
      height: 600,
    };
  }

  // Hydrogen's view element is the card root: it sends `shopify:product:view`
  // once, when half of the card is visible. It needs a box (`block`) to be
  // measured.
  return (
    <ProductView
      product={product}
      context={viewContext}
      className={clsx("block rounded-md", className)}
      style={
        {
          backgroundColor: pcardBackgroundColor,
          "--pcard-image-ratio": calculateAspectRatio(image, pcardImageRatio),
        } as React.CSSProperties
      }
    >
      <div className="group relative">
        <Link
          to={productHref}
          prefetch="intent"
          onClick={() => {
            setIsClicked(true);
            claimImageExpand();
          }}
          className="group relative block aspect-(--pcard-image-ratio) overflow-hidden rounded-t-md"
        >
          {/* Loading skeleton overlay */}
          {isImageLoading && <Spinner className="bg-gray-100" />}
          <Image
            className={clsx([
              "absolute inset-0",
              pcardShowImageOnHover &&
                secondImage &&
                "transition-opacity duration-300 group-hover:opacity-50",
              isClicked &&
                isTransitioning &&
                "[&_img]:[view-transition-name:image-expand]",
            ])}
            sizes="(min-width: 64em) 25vw, (min-width: 48em) 30vw, 45vw"
            data={image}
            alt={
              image.altText || t("product.pictureOf", { name: product.title })
            }
            loading={aboveTheFold ? "eager" : "lazy"}
            onLoad={() => setIsImageLoading(false)}
          />
          {pcardShowImageOnHover && secondImage && (
            <Image
              className={clsx([
                "absolute inset-0",
                "opacity-0 transition-opacity duration-300 group-hover:opacity-100",
                // Touch screens never show it; hidden, it isn't downloaded.
                "[@media(hover:none)]:hidden",
              ])}
              sizes="(min-width: 64em) 25vw, (min-width: 48em) 30vw, 45vw"
              data={secondImage}
              alt={
                secondImage.altText ||
                t("product.secondPictureOf", { name: product.title })
              }
              loading="lazy"
            />
          )}
        </Link>
        <div className="absolute top-2.5 right-2.5 flex gap-1">
          {isBundle && pcardShowBundleBadge && (
            <BundleBadge
              badgeStyle={badgeStyle}
              bundleBadgeColor={bundleBadgeColor}
            />
          )}
          {pcardShowSaleBadge && (
            <SaleBadge
              price={(selectedVariant || firstVariant)?.price as MoneyV2}
              compareAtPrice={
                (selectedVariant || firstVariant)?.compareAtPrice as MoneyV2
              }
              badgeStyle={badgeStyle}
              saleBadgeColor={saleBadgeColor}
            />
          )}
          {pcardShowBestSellerBadge && isBestSellerProduct && (
            <BestSellerBadge
              badgeStyle={badgeStyle}
              bestSellerBadgeColor={bestSellerBadgeColor}
            />
          )}
          {pcardShowNewBadge && (
            <NewBadge
              publishedAt={product.publishedAt}
              badgeStyle={badgeStyle}
              newBadgeColor={newBadgeColor}
              newBadgeDaysOld={newBadgeDaysOld}
            />
          )}
          {pcardShowOutOfStockBadge && (
            <SoldOutBadge
              badgeStyle={badgeStyle}
              soldOutBadgeColor={soldOutBadgeColor}
            />
          )}
        </div>
        {pcardEnableQuickShop && (
          <QuickShopTrigger
            productHandle={product.handle}
            showOnHover={pcardShowQuickShopOnHover}
            buttonType={pcardQuickShopButtonType}
            panelType={pcardQuickShopPanelType}
            trackingParameters={trackingParameters}
          />
        )}
      </div>
      <div
        className={clsx(
          "space-y-2 py-3 text-sm",
          pcardBackgroundColor && "px-2",
          isVertical && [
            pcardAlignment === "left" && "text-left",
            pcardAlignment === "center" && "text-center",
            pcardAlignment === "right" && "text-right",
          ],
        )}
      >
        {pcardShowVendor && (
          <div className="text-body-subtle uppercase">{product.vendor}</div>
        )}
        {pcardShowReviews && (
          <JudgemeStarsRating
            productHandle={product.handle}
            ratingText={t("review.ratingSummary")}
            noReviewsText={t("review.noReviews")}
            errorText=""
          />
        )}
        <div
          className={clsx(
            "flex",
            isVertical
              ? [
                  "flex-col gap-1",
                  [
                    pcardAlignment === "left" && "items-start",
                    pcardAlignment === "center" && "items-center",
                    pcardAlignment === "right" && "items-end",
                  ],
                ]
              : "justify-between gap-4",
          )}
        >
          <Link
            to={productHref}
            prefetch="intent"
            className="inline-block font-semibold"
          >
            <RevealUnderline className="leading-normal">
              {product.title}
            </RevealUnderline>
          </Link>
          {pcardShowLowestPrice ? (
            <div className="flex gap-1">
              <span>{t("product.from")}</span>
              <Money withoutTrailingZeros data={minVariantPrice} />
            </div>
          ) : (
            <VariantPrices
              variant={selectedVariant || firstVariant}
              showCompareAtPrice={pcardShowSalePrice}
            />
          )}
        </div>
        <ProductCardOptions
          product={product}
          trackingParameters={trackingParameters}
          selectedVariant={selectedVariant}
          setSelectedVariant={(variant: ProductVariantFragment) => {
            // Only show loading if variant has a different image
            if (variant.image?.url !== selectedVariant?.image?.url) {
              setIsImageLoading(true);
            }
            setSelectedVariant(variant);
          }}
          className={clsx(
            isVertical && [
              pcardAlignment === "left" && "justify-start",
              pcardAlignment === "center" && "justify-center",
              pcardAlignment === "right" && "justify-end",
            ],
          )}
        />
      </div>
    </ProductView>
  );
}

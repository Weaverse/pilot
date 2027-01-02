import type { ProductVariantComponent } from "@shopify/hydrogen/storefront-api-types";
import {
  createSchema,
  useTranslation,
  type WeaverseComponentProps,
  type WeaverseProduct,
} from "@weaverse/hydrogen/react-router";
import { useState } from "react";
import Link from "~/components/link";
import { AddToCartButton } from "~/components/product/add-to-cart-button";
import { ProductBadges } from "~/components/product/badges";
import { BundledVariants } from "~/components/product/bundled-variants";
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
import { Prose } from "~/components/prose";
import { ScrollReveal } from "~/components/scroll-reveal";
import { layoutInputs, Section } from "~/components/section";
import { cn } from "~/utils/cn";
import JudgemeStarsRating from "../main-product/judgeme-stars-rating";
import type { SingleProductLoaderData } from "./loader";
import { SingleProductPlaceholder } from "./placeholder";

export { loader } from "./loader";

export interface SingleProductData {
  productsCount: number;
  product: WeaverseProduct;
  showThumbnails: boolean;
  groupMediaByVariant?: boolean;
  groupByOption?: string;
}

interface SingleProductProps
  extends WeaverseComponentProps<SingleProductLoaderData>, SingleProductData {}

export default function SingleProduct(props: SingleProductProps) {
  let {
    loaderData,
    product: _product,
    showThumbnails,
    groupMediaByVariant,
    groupByOption,
    ...rest
  } = props;

  let product = loaderData?.product;
  let variants = loaderData?.variants ?? [];

  if (!product) {
    return <SingleProductPlaceholder {...rest} />;
  }

  // Its own product form: the section selects in place on whatever page it
  // sits on, and the loader's full variant list resolves every combination.
  return (
    <ProductProvider
      product={{
        ...product,
        adjacentVariants: variants.length ? variants : product.adjacentVariants,
      }}
    >
      <SingleProductContent
        {...rest}
        product={product}
        showThumbnails={showThumbnails}
        groupMediaByVariant={groupMediaByVariant}
        groupByOption={groupByOption}
      />
    </ProductProvider>
  );
}

function SingleProductContent({
  product,
  showThumbnails,
  groupMediaByVariant,
  groupByOption,
  ...rest
}: Omit<SingleProductProps, "product" | "loaderData"> & {
  product: ProductFormData;
}) {
  let { t } = useTranslation();
  let [quantity, setQuantity] = useState<number>(1);
  let selectedVariant = useSelectedVariant(product);

  let isBundle = Boolean(product?.isBundle?.requiresComponents);
  let bundledVariants = isBundle ? product?.isBundle?.components.nodes : null;
  let atcText = t("product.addToCart");
  if (selectedVariant?.availableForSale) {
    atcText = t(isBundle ? "product.addBundleToCart" : "product.addToCart");
  } else if (selectedVariant?.quantityAvailable === -1) {
    atcText = t("product.unavailable");
  } else {
    atcText = t("product.soldOut");
  }

  return (
    <Section {...rest}>
      <div>
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2 lg:gap-12">
          <div
            className={cn(
              "relative min-w-0",
              showThumbnails && "[--thumbs-width:7rem]",
            )}
          >
            <ProductMedia
              mediaLayout="slider"
              imageAspectRatio="adapt"
              media={product?.media.nodes}
              selectedVariant={selectedVariant}
              showThumbnails={showThumbnails}
              groupMediaByVariant={groupMediaByVariant}
              groupByOption={groupByOption}
              product={product}
            />
            <ProductBadges
              product={product}
              selectedVariant={selectedVariant}
              className="absolute top-4 left-4 z-10"
            />
          </div>
          <ScrollReveal
            animation="slide-in"
            className="flex flex-col justify-start space-y-5"
          >
            <div className="space-y-4">
              <h3 className="tracking-tight">{product?.title}</h3>
              <VariantPrices variant={selectedVariant} />
              <JudgemeStarsRating
                productHandle={product.handle}
                ratingText={t("review.ratingSummary")}
                noReviewsText={t("review.noReviews")}
                errorText=""
              />
              <Prose
                as="p"
                unstyled
                html={product?.summary}
                className="line-clamp-5 leading-relaxed"
              />
              {isBundle && (
                <div className="space-y-3">
                  <h4 className="text-2xl">{t("product.bundledProducts")}</h4>
                  <BundledVariants
                    variants={bundledVariants as ProductVariantComponent[]}
                  />
                </div>
              )}
              <VariantSelector product={product} />
            </div>
            <Quantity value={quantity} onChange={setQuantity} />
            <AddToCartButton
              product={product}
              quantity={quantity}
              variant="primary"
              className="-mt-2"
              data-test="add-to-cart"
            >
              {atcText}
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
              to={`/products/${product.handle}`}
              prefetch="intent"
              variant="underline"
              className="w-fit"
            >
              {t("product.viewFullDetails")}
            </Link>
          </ScrollReveal>
        </div>
      </div>
    </Section>
  );
}

export const schema = createSchema({
  type: "single-product",
  title: "Single product",
  previewImage:
    "https://cdn.shopify.com/s/files/1/0728/0410/6547/files/single-product.v2.webp?v=1797482863",
  settings: [
    {
      group: "Layout",
      inputs: layoutInputs,
    },
    {
      group: "Product",
      inputs: [
        {
          label: "Select product",
          type: "product",
          name: "product",
          shouldRevalidate: true,
        },
      ],
    },
    {
      group: "Product Media",
      inputs: [
        {
          label: "Show thumbnails",
          name: "showThumbnails",
          type: "switch",
          defaultValue: false,
        },
        {
          label: "Group media by variant",
          name: "groupMediaByVariant",
          type: "switch",
          defaultValue: false,
          helpText:
            "When enabled, only images matching the selected variant option will be displayed",
        },
        {
          type: "text",
          name: "groupByOption",
          label: "Group by option name",
          defaultValue: "Color",
          placeholder: "Color",
          helpText:
            "The product option name used to group media (e.g., Color, Colour)",
          condition: (data: SingleProductData) =>
            data.groupMediaByVariant === true,
        },
      ],
    },
  ],
});

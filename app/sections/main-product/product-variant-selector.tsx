import {
  createSchema,
  useTranslation,
  type WeaverseComponentProps,
} from "@weaverse/hydrogen/react-router";
import { useLoaderData, useLocation } from "react-router";
import { Banner } from "~/components/banner";
import type { ProductFormData } from "~/components/product/product-form";
import type { loader as productRouteLoader } from "~/routes/products/product";
import { elementAttributes } from "~/utils/element-attributes";
import { ProductVariants } from "./variants";

interface ProductVariantSelectorProps extends WeaverseComponentProps {}

export default function ProductVariantSelector(
  props: ProductVariantSelectorProps,
) {
  const { ...rest } = props;
  const { product, isRequestedVariantMissing } =
    useLoaderData<typeof productRouteLoader>();

  if (!product) {
    return null;
  }

  return (
    <div {...elementAttributes(rest)}>
      {isRequestedVariantMissing && <UnavailableNotice product={product} />}
      <ProductVariants product={product} />
    </div>
  );
}

/**
 * Tells a shopper whose link asked for a combination that doesn't exist which
 * variant the page shows instead, until they pick an option themselves.
 */
function UnavailableNotice({ product }: { product: ProductFormData }) {
  const { t } = useTranslation();
  const { state } = useLocation();
  const variant = product.selectedOrFirstAvailableVariant;
  if (!variant || state?.variantId) {
    return null;
  }
  return (
    <Banner role="status" className="mb-5 text-left">
      {t("product.combinationUnavailable", { variant: variant.title })}
    </Banner>
  );
}

export const schema = createSchema({
  type: "mp--variant-selector",
  title: "Variant selector",
  limit: 1,
  enabled: ({ page }) => page.type === "PRODUCT",
  settings: [],
});

import {
  createSchema,
  type WeaverseComponentProps,
} from "@weaverse/hydrogen/react-router";
import { Fragment } from "react";
import { useLoaderData } from "react-router";
import { ProductBadges } from "~/components/product/badges";
import { useSelectedVariant } from "~/components/product/product-form";
import type { loader as productRouteLoader } from "~/routes/products/product";
import { elementAttributes } from "~/utils/element-attributes";

interface ProductBadgesComponentProps extends WeaverseComponentProps {}

export default function ProductBadgesComponent(
  props: ProductBadgesComponentProps,
) {
  const { ...rest } = props;
  const { product } = useLoaderData<typeof productRouteLoader>();

  const selectedVariant = useSelectedVariant(product);

  return (
    <div
      {...elementAttributes(rest)}
      className="absolute top-2 left-2 z-1 flex items-center gap-2 text-sm empty:hidden md:top-4 md:left-[calc(var(--thumbs-width,0px)+1rem)]"
    >
      <ProductBadges
        as={Fragment}
        product={product}
        selectedVariant={selectedVariant}
      />
    </div>
  );
}

export const schema = createSchema({
  type: "mp--badges",
  title: "Badges",
  limit: 1,
  enabled: ({ page }) => page.type === "PRODUCT",
  settings: [
    {
      group: "General",
      inputs: [
        {
          type: "heading",
          label: "Badge configuration",
          helpText:
            "Badge display settings are configured globally in Theme Settings. Go to Theme Settings to customize which badges are shown and their appearance.",
        },
      ],
    },
  ],
});

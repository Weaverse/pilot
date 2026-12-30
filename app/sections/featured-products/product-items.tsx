import {
  createSchema,
  useParentInstance,
} from "@weaverse/hydrogen/react-router";
import type { VariantProps } from "class-variance-authority";
import { cva } from "class-variance-authority";
import { ProductCard } from "~/components/product-card";
import { ProductCardPlaceholder } from "~/components/product-card/placeholder";
import { Swimlane } from "~/components/swimlane";
import { elementAttributes } from "~/utils/element-attributes";
import { PLACEHOLDER_PRODUCTS } from "~/utils/placeholder";
import type { FeaturedProductsLoaderData } from "./index";

const variants = cva("", {
  variants: {
    gap: {
      8: "gap-2",
      12: "gap-3",
      16: "gap-4",
      20: "gap-5",
      24: "gap-6",
      28: "gap-7",
      32: "gap-8",
    },
  },
  defaultVariants: {
    gap: 16,
  },
});

interface ProductItemsProps extends VariantProps<typeof variants> {}

function ProductItems(props: ProductItemsProps) {
  const { gap, ...rest } = props;
  const parent = useParentInstance();
  const loaderData: FeaturedProductsLoaderData | undefined =
    parent.data?.loaderData;

  return (
    <div {...elementAttributes(rest)}>
      <Swimlane className={variants({ gap })}>
        {loaderData?.isPlaceholder &&
          PLACEHOLDER_PRODUCTS.map((product) => (
            <ProductCardPlaceholder
              key={product.image}
              product={product}
              className="w-80 shrink-0 snap-start"
            />
          ))}
        {loaderData?.products?.nodes?.map((product) => (
          <ProductCard
            key={product.id}
            product={product}
            className="w-80 snap-start"
          />
        ))}
      </Swimlane>
    </div>
  );
}

export default ProductItems;

export const schema = createSchema({
  type: "featured-products-items",
  title: "Product items",
  settings: [
    {
      group: "Product items",
      inputs: [
        {
          type: "range",
          name: "gap",
          label: "Items gap",
          configs: {
            min: 8,
            max: 32,
            step: 4,
          },
          defaultValue: 16,
        },
      ],
    },
  ],
});

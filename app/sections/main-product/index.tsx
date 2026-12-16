import { createSchema } from "@weaverse/hydrogen/react-router";
import clsx from "clsx";
import { useLoaderData } from "react-router";
import { layoutInputs, Section, type SectionProps } from "~/components/section";
import type { loader as productRouteLoader } from "~/routes/products/product";

interface MainProductProps extends SectionProps {}

export default function MainProduct(props: MainProductProps) {
  const { children, ...rest } = props;
  const { product } = useLoaderData<typeof productRouteLoader>();

  if (product) {
    return (
      <Section {...rest} overflow="unset" animate={false}>
        <div
          className={clsx([
            "@container/main-product",
            "space-y-5 lg:grid lg:space-y-0",
            "lg:gap-[clamp(30px,5%,60px)]",
            "lg:grid-cols-[1fr_clamp(360px,45%,480px)]",
          ])}
        >
          {children}
        </div>
      </Section>
    );
  }
  return <div>No product data...</div>;
}

export const schema = createSchema({
  type: "main-product",
  title: "Main product",
  previewImage:
    "https://cdn.shopify.com/s/files/1/0728/0410/6547/files/main-product.v1.webp?v=1797395912",
  childTypes: ["mp--media", "mp--info"],
  limit: 1,
  enabled: ({ page }) => page.type === "PRODUCT",
  settings: [{ group: "Layout", inputs: layoutInputs }],
  presets: {
    width: "stretch",
    verticalPadding: "small",
    children: [
      {
        type: "mp--media",
      },
      {
        type: "mp--info",
      },
    ],
  },
});

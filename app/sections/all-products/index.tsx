import { createSchema } from "@weaverse/hydrogen/react-router";
import { useLoaderData } from "react-router";
import type { AllProductsQuery } from "~/routes/products/list";
import { layoutInputs, Section, type SectionProps } from "~/components/section";

interface AllProductsProps extends SectionProps {}

export default function AllProducts(props: AllProductsProps) {
  const { children, ...rest } = props;
  const { products } = useLoaderData<AllProductsQuery>();

  if (products) {
    return (
      <Section {...rest} overflow="unset" animate={false}>
        {children}
      </Section>
    );
  }
  return <Section {...rest} />;
}

export const schema = createSchema({
  type: "all-products",
  title: "All products",
  previewImage:
    "https://cdn.shopify.com/s/files/1/0728/0410/6547/files/all-products.v2.webp?v=1797482863",
  limit: 1,
  enabled: ({ page }) => page.type === "ALL_PRODUCTS",
  childTypes: ["heading", "paragraph", "ap--toolbar", "ap--product-grid"],
  settings: [
    {
      group: "Layout",
      inputs: layoutInputs.filter((inp) => inp.name !== "divider"),
    },
  ],
  presets: {
    children: [
      {
        type: "heading",
        content: "All Products",
        as: "h3",
        weight: "500",
        alignment: "center",
      },
      {
        type: "paragraph",
        content: "Explore our full catalog of products.",
        alignment: "center",
        width: "narrow",
      },
      { type: "ap--toolbar" },
      { type: "ap--product-grid" },
    ],
  },
});

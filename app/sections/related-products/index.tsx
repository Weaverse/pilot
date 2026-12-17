import { createSchema } from "@weaverse/hydrogen/react-router";
import { layoutInputs, Section, type SectionProps } from "~/components/section";

interface RelatedProductsProps extends SectionProps {
  ref: React.Ref<HTMLElement>;
}

export default function RelatedProducts(props: RelatedProductsProps) {
  let { ref, children, ...rest } = props;
  return (
    <Section ref={ref} {...rest}>
      {children}
    </Section>
  );
}

export const schema = createSchema({
  type: "related-products",
  title: "Related products",
  previewImage:
    "https://cdn.shopify.com/s/files/1/0728/0410/6547/files/related-products.v2.webp?v=1797482863",
  limit: 1,
  childTypes: ["subheading", "heading", "paragraph", "related-products--items"],
  enabled: ({ page }) => page.type === "PRODUCT",
  settings: [
    {
      group: "Layout",
      inputs: layoutInputs.filter((i) => i.name !== "borderRadius"),
    },
  ],
  presets: {
    gap: 22,
    verticalPadding: "small",
    children: [
      {
        type: "heading",
        content: "You may also like",
        as: "h4",
        alignment: "left",
      },
      {
        type: "related-products--items",
      },
    ],
  },
});

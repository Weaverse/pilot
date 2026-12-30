import { createSchema } from "@weaverse/hydrogen/react-router";
import { createContext, useId } from "react";
import type { SectionProps } from "~/components/section";
import { layoutInputs, Section } from "~/components/section";

/** The radio group name shared by a section's tabs. */
export const TabGroupContext = createContext("");

/**
 * Product tabs with no JavaScript: each tab renders a hidden radio, its label
 * and its panel as siblings. Labels line up first, panels wrap below them
 * (`order`), and the checked radio's panel shows (see `.tabbed-products` in
 * app.css). The first tab shows until another is picked.
 */
export default function TabbedProducts(props: SectionProps) {
  let { children, ...rest } = props;
  let group = useId();

  return (
    <Section
      {...rest}
      containerClassName="tabbed-products flex flex-wrap items-end justify-center gap-x-8 gap-y-8 *:basis-full [&>label]:basis-auto md:[&>:not(label,input,.tab-panel)]:mr-auto md:[&>:not(label,input,.tab-panel)]:basis-auto md:[&>:not(label,input,.tab-panel)]:text-left"
    >
      <TabGroupContext value={group}>{children}</TabGroupContext>
    </Section>
  );
}

export const schema = createSchema({
  type: "tabbed-products",
  title: "Tabbed products",
  previewImage:
    "https://cdn.shopify.com/s/files/1/0728/0410/6547/files/tabbed-products.v2.webp?v=1797482736",
  settings: [{ group: "Layout", inputs: layoutInputs }],
  childTypes: ["heading", "subheading", "paragraph", "tabbed-products--tab"],
  presets: {
    gap: 32,
    children: [
      { type: "heading", content: "Shop by category" },
      {
        type: "tabbed-products--tab",
        label: "Best sellers",
        selectionMethod: "manual",
      },
      {
        type: "tabbed-products--tab",
        label: "New arrivals",
        selectionMethod: "manual",
      },
      {
        type: "tabbed-products--tab",
        label: "On sale",
        selectionMethod: "manual",
      },
    ],
  },
});

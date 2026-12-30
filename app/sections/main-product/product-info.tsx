import {
  createSchema,
  type WeaverseComponentProps,
} from "@weaverse/hydrogen/react-router";
import { elementAttributes } from "~/utils/element-attributes";

interface ProductInfoProps extends WeaverseComponentProps {}

export default function ProductInfo(props: ProductInfoProps) {
  const { children, ...rest } = props;

  return (
    <div {...elementAttributes(rest)}>
      <div
        className="sticky flex flex-col justify-start gap-5"
        style={{ top: "calc(var(--height-nav) + 20px)" }}
      >
        {children}
      </div>
    </div>
  );
}

export const schema = createSchema({
  type: "mp--info",
  title: "Product Info",
  limit: 1,
  childTypes: [
    "mp--breadcrumb",
    "mp--promo-text",
    "mp--availability",
    "mp--vendor",
    "mp--title",
    "mp--prices",
    "judgeme-stars-rating",
    "mp--summary",
    "mp--bundled-variants",
    "mp--variant-selector",
    "mp--quantity-selector",
    "mp--atc-buttons",
    "mp--estimated-delivery",
    "mp--highlights",
    "mp--collapsible-details",
  ],
  enabled: ({ page }) => page.type === "PRODUCT",
  presets: {
    children: [
      { type: "mp--vendor" },
      { type: "mp--title" },
      { type: "mp--prices" },
      { type: "judgeme-stars-rating" },
      { type: "mp--summary" },
      { type: "mp--promo-text" },
      { type: "mp--availability" },
      { type: "mp--bundled-variants" },
      { type: "mp--variant-selector" },
      { type: "mp--quantity-selector" },
      { type: "mp--atc-buttons" },
      { type: "mp--estimated-delivery" },
      { type: "mp--highlights" },
      { type: "mp--collapsible-details" },
    ],
  },
});

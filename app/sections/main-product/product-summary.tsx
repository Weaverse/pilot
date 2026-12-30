import {
  createSchema,
  type WeaverseComponentProps,
} from "@weaverse/hydrogen/react-router";
import { useLoaderData } from "react-router";
import type { loader as productRouteLoader } from "~/routes/products/product";
import { elementAttributes } from "~/utils/element-attributes";

interface ProductSummaryProps extends WeaverseComponentProps {}

export default function ProductSummary(props: ProductSummaryProps) {
  const { ...rest } = props;
  const { product } = useLoaderData<typeof productRouteLoader>();

  if (!product?.summary) {
    return null;
  }

  return (
    <div {...elementAttributes(rest)} className="empty:hidden">
      <p className="leading-relaxed">{product.summary}</p>
    </div>
  );
}

export const schema = createSchema({
  type: "mp--summary",
  title: "Summary",
  limit: 1,
  enabled: ({ page }) => page.type === "PRODUCT",
  settings: [],
});

import {
  createSchema,
  type WeaverseComponentProps,
} from "@weaverse/hydrogen/react-router";
import { useLoaderData } from "react-router";
import type { loader as productRouteLoader } from "~/routes/products/product";
import { elementAttributes } from "~/utils/element-attributes";

interface ProductVendorProps extends WeaverseComponentProps {}

export default function ProductVendor(props: ProductVendorProps) {
  const { ...rest } = props;
  const { product } = useLoaderData<typeof productRouteLoader>();

  if (!product?.vendor) {
    return null;
  }

  return (
    <div {...elementAttributes(rest)} className="empty:hidden">
      <span className="text-body-subtle">{product.vendor}</span>
    </div>
  );
}

export const schema = createSchema({
  type: "mp--vendor",
  title: "Vendor",
  limit: 1,
  enabled: ({ page }) => page.type === "PRODUCT",
  settings: [],
});

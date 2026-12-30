import { useThemeSettings } from "@weaverse/hydrogen/react-router";
import { Image } from "~/components/image";
import { useWeaverseStudioCheck } from "~/hooks/use-weaverse-studio-check";
import type { ThemeSettings } from "~/types/weaverse";
import { cn } from "~/utils/cn";
import { calculateAspectRatio } from "~/utils/image";
import {
  PLACEHOLDER_PRODUCTS,
  type PlaceholderProduct,
} from "~/utils/placeholder";

/**
 * Stands in for a `ProductCard` until the merchant selects a product. Only in
 * Studio: shoppers must not see a product and a price that don't exist.
 */
export function ProductCardPlaceholder({
  product = PLACEHOLDER_PRODUCTS[0],
  className,
}: {
  product?: PlaceholderProduct;
  className?: string;
}) {
  const { pcardImageRatio } = useThemeSettings<ThemeSettings>();
  const isDesignMode = useWeaverseStudioCheck();
  if (!isDesignMode) {
    return null;
  }
  return (
    <div className={cn("rounded-md", className)}>
      <Image
        data={{ url: product.image, altText: "" }}
        aspectRatio={calculateAspectRatio({}, pcardImageRatio)}
        sizes="auto"
        // Its own height, not the row's: a stretched image hides the text.
        className="h-auto rounded-b-none"
      />
      <div className="flex justify-between gap-4 py-3 text-sm">
        <span className="font-semibold">{product.title}</span>
        <span>{product.price}</span>
      </div>
    </div>
  );
}

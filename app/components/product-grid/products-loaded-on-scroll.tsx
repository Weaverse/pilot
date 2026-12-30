import { useEffect } from "react";
import { useNavigate, useNavigation } from "react-router";
import type { ProductCardFragment } from "~/graphql/fragments";
import {
  ProductCard,
  type ProductCardViewContext,
} from "~/components/product-card";
import { useProductGridStore } from "./store";

interface ProductsLoadedOnScrollProps {
  /** Search results also carry `trackingParameters` for their links. */
  nodes: (ProductCardFragment & { trackingParameters?: string | null })[];
  inView: boolean;
  nextPageUrl: string;
  hasNextPage: boolean;
  state: unknown;
  minCardWidth: number;
  gapX: number;
  gapY: number;
  viewContext: Extract<ProductCardViewContext, "collection" | "search">;
}

export function ProductsLoadedOnScroll({
  nodes,
  inView,
  nextPageUrl,
  hasNextPage,
  state,
  minCardWidth,
  gapX,
  gapY,
  viewContext,
}: ProductsLoadedOnScrollProps) {
  const navigate = useNavigate();
  // Loading the next page is a navigation too, so starting it while another one
  // is on its way (a tapped product, a filter) would cancel that one.
  const isIdle = useNavigation().state === "idle";
  let setDisplayedCount = useProductGridStore((s) => s.setDisplayedCount);

  useEffect(() => {
    setDisplayedCount(nodes.length);
  }, [nodes.length, setDisplayedCount]);

  useEffect(() => {
    if (inView && hasNextPage && isIdle) {
      navigate(nextPageUrl, {
        replace: true,
        preventScrollReset: true,
        state,
      });
    }
  }, [inView, navigate, state, nextPageUrl, hasNextPage, isIdle]);

  return (
    <div
      style={
        {
          "--min-card-width": `${minCardWidth}px`,
          rowGap: `${gapY}px`,
          columnGap: `${gapX}px`,
        } as React.CSSProperties
      }
      className="grid w-full grid-cols-[repeat(auto-fill,minmax(min(var(--min-card-width),100%),1fr))]"
    >
      {nodes.map((product, index) => (
        <ProductCard
          key={product.id}
          product={product}
          aboveTheFold={index < 4}
          viewContext={viewContext}
          trackingParameters={product.trackingParameters}
        />
      ))}
    </div>
  );
}

import { useEffect } from "react";
import { useNavigate } from "react-router";
import type { ProductCardFragment } from "~/graphql/fragments";
import {
  ProductCard,
  type ProductCardViewContext,
} from "~/components/product-card";
import { useProductGridStore } from "./store";

interface ProductsLoadedOnScrollProps {
  nodes: ProductCardFragment[];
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
  let setDisplayedCount = useProductGridStore((s) => s.setDisplayedCount);

  useEffect(() => {
    setDisplayedCount(nodes.length);
  }, [nodes.length, setDisplayedCount]);

  useEffect(() => {
    if (inView && hasNextPage) {
      navigate(nextPageUrl, {
        replace: true,
        preventScrollReset: true,
        state,
      });
    }
  }, [inView, navigate, state, nextPageUrl, hasNextPage]);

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
        />
      ))}
    </div>
  );
}

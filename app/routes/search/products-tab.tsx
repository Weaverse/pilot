import { useTranslation } from "@weaverse/hydrogen/react-router";
import { useInView } from "react-intersection-observer";
import { Button } from "~/components/button";
import { Pagination } from "~/components/pagination";
import { ProductsLoadedOnScroll } from "~/components/product-grid/products-loaded-on-scroll";
import type { SearchPageQuery } from "./index";
import { TabNoResults } from "./tab-no-results";

interface ProductsTabProps {
  products: SearchPageQuery["products"];
  productsCount: number;
  searchTerm: string;
}

export function ProductsTab({
  products,
  productsCount,
  searchTerm,
}: ProductsTabProps) {
  const { ref: inViewRef, inView } = useInView();
  const { t } = useTranslation();

  if (productsCount === 0) {
    return <TabNoResults type="products" searchTerm={searchTerm} />;
  }

  return (
    <Pagination connection={products}>
      {({
        nodes,
        state,
        hasNextPage,
        hasPreviousPage,
        nextPageUrl,
        isLoading,
        PreviousLink,
      }) => (
        <>
          {hasPreviousPage && (
            <PreviousLink className="mb-8 flex justify-center">
              <Button variant="outline">
                {isLoading
                  ? t("pagination.loading")
                  : t("pagination.loadPrevious")}
              </Button>
            </PreviousLink>
          )}
          <ProductsLoadedOnScroll
            viewContext="search"
            nodes={nodes}
            inView={inView}
            nextPageUrl={nextPageUrl}
            hasNextPage={hasNextPage}
            state={state}
            minCardWidth={280}
            gapX={16}
            gapY={24}
          />
          {hasNextPage && (
            <div ref={inViewRef} className="mt-8 flex justify-center">
              <Button variant="outline">{t("pagination.loading")}</Button>
            </div>
          )}
        </>
      )}
    </Pagination>
  );
}

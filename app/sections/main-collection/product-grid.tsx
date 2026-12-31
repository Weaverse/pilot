import {
  filterEquals,
  getFilterRemovalUrl,
  type ProductFilter,
} from "@shopify/hydrogen";
import { useCollection, useCollectionActions } from "@shopify/hydrogen/react";
import {
  createSchema,
  type WeaverseComponentProps,
  useTranslation,
} from "@weaverse/hydrogen/react-router";
import type { MouseEvent } from "react";
import { useInView } from "react-intersection-observer";
import { useLoaderData, useLocation, useSearchParams } from "react-router";
import type { CollectionQuery } from "~/routes/collections/collection-query";
import { Icon } from "~/components/icon";
import Link, { variants } from "~/components/link";
import { Pagination } from "~/components/pagination";
import { ProductsLoadedOnScroll } from "~/components/product-grid/products-loaded-on-scroll";
import type { AppliedFilter } from "~/types/others";
import { cn } from "~/utils/cn";
import { elementAttributes } from "~/utils/element-attributes";

interface ProductGridData {
  minCardWidth: number;
  gapX: number;
  gapY: number;
  loadMoreBehavior: "infinite-scroll" | "button-click";
  loadPrevText: string;
  loadMoreText: string;
}

interface ProductGridProps extends WeaverseComponentProps, ProductGridData {}

function ProductGrid(props: ProductGridProps) {
  const {
    minCardWidth,
    gapX,
    gapY,
    loadMoreBehavior,
    loadPrevText,
    loadMoreText,
    ...rest
  } = props;

  const { collection, appliedFilters } = useLoaderData<
    CollectionQuery & {
      collections: Array<{ handle: string; title: string }>;
      appliedFilters: AppliedFilter[];
    }
  >();

  const [params] = useSearchParams();
  const location = useLocation();
  const { pathname } = location;
  const { ref: inViewRef, inView } = useInView();
  const isInfiniteScroll = loadMoreBehavior === "infinite-scroll";
  // Stale products stay visible while new filters or sort load.
  const isBrowsing = useCollection((state) => state.status === "loading");
  const activeFilters = useCollection((state) => state.filters);
  const { t } = useTranslation();
  const { toggleFilter, reset } = useCollectionActions();

  // Removing filters goes through the store, which sends Shopify's collection
  // update event. The links' URLs still serve new tabs and pages without
  // JavaScript. Like the links, both add a history entry, so Back restores
  // what was removed.
  function handleFilterRemove(event: MouseEvent, filter: ProductFilter) {
    if (!isPlainClick(event)) return;
    event.preventDefault();
    // The chip stays until the new products load; a second click must not
    // toggle the filter back on.
    if (activeFilters.some((active) => filterEquals(active, filter))) {
      toggleFilter(filter, { history: "push" });
    }
  }

  function handleClearAll(event: MouseEvent) {
    if (!isPlainClick(event)) return;
    event.preventDefault();
    if (activeFilters.length > 0) {
      reset({ history: "push" });
    }
  }

  return (
    <div
      {...elementAttributes(rest)}
      aria-busy={isBrowsing}
      className={cn(
        "grow space-y-6 overflow-hidden pt-6 pb-8 transition-opacity lg:pt-6 lg:pb-20",
        isBrowsing && "opacity-60",
      )}
    >
      {appliedFilters.length > 0 ? (
        <div className="flex flex-wrap items-center gap-6">
          <div className="flex items-center gap-2">
            {appliedFilters.map((filter: AppliedFilter) => {
              const { label } = filter;
              return (
                <Link
                  key={JSON.stringify(filter.filter)}
                  to={`${pathname}${getFilterRemovalUrl(params, filter.filter)}`}
                  className="border-line-subtle hover:border-line items-center gap-2 border px-2 py-1"
                  variant="custom"
                  preventScrollReset
                  onClick={(event) => handleFilterRemove(event, filter.filter)}
                >
                  <span>{label}</span>
                  <Icon name="x" className="h-4 w-4" />
                </Link>
              );
            })}
          </div>
          {appliedFilters.length > 1 ? (
            <Link
              to={pathname}
              variant="underline"
              aria-label={t("collection.clearAllFiltersAriaLabel")}
              preventScrollReset
              onClick={handleClearAll}
            >
              {t("collection.clearAllFilters")}
            </Link>
          ) : null}
        </div>
      ) : null}
      {collection.products.nodes.length > 0 ? (
        <Pagination connection={collection.products}>
          {({
            nodes,
            isLoading,
            nextPageUrl,
            hasNextPage,
            hasPreviousPage,
            PreviousLink,
            NextLink,
            state,
          }) => (
            <div className="flex w-full flex-col items-center gap-8">
              {hasPreviousPage && (
                <PreviousLink
                  className={cn("mx-auto", variants({ variant: "outline" }))}
                >
                  {isLoading ? t("pagination.loading") : loadPrevText}
                </PreviousLink>
              )}
              <ProductsLoadedOnScroll
                viewContext="collection"
                nodes={nodes}
                inView={isInfiniteScroll && inView}
                nextPageUrl={nextPageUrl}
                hasNextPage={hasNextPage}
                state={state}
                minCardWidth={minCardWidth || 400}
                gapX={gapX || 16}
                gapY={gapY || 24}
              />
              {hasNextPage && (
                // Not on the link: React Router gives its anchor a new ref on every
                // render, and the observer would start over each time.
                <div ref={isInfiniteScroll ? inViewRef : undefined}>
                  <NextLink
                    className={cn("mx-auto", variants({ variant: "outline" }))}
                  >
                    {isInfiniteScroll || isLoading
                      ? t("pagination.loading")
                      : loadMoreText}
                  </NextLink>
                </div>
              )}
            </div>
          )}
        </Pagination>
      ) : (
        <div className="flex flex-col items-center justify-center gap-3 pt-20">
          <Icon name="funnel-x-light" size={50} />
          <div className="text-lg">
            {t("collection.noProductsMatchedFilters")}
          </div>
        </div>
      )}
    </div>
  );
}

/** A click that would navigate this tab, not open a new tab or window. */
function isPlainClick(event: MouseEvent) {
  return (
    event.button === 0 &&
    !(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
  );
}

export default ProductGrid;

export const schema = createSchema({
  type: "mc--product-grid",
  title: "Products grid",
  settings: [
    {
      group: "Products grid",
      inputs: [
        {
          type: "range",
          name: "minCardWidth",
          label: "Minimum card width",
          defaultValue: 400,
          configs: {
            min: 200,
            max: 600,
            step: 20,
            unit: "px",
          },
          helpText:
            "Cards automatically span to fill gaps while staying close to this minimum width",
        },
        {
          type: "range",
          name: "gapX",
          label: "Horizontal gap",
          defaultValue: 16,
          configs: {
            min: 0,
            max: 64,
            step: 4,
            unit: "px",
          },
          helpText:
            "Gap between cards horizontally (applies to lg screens and above)",
        },
        {
          type: "range",
          name: "gapY",
          label: "Vertical gap",
          defaultValue: 24,
          configs: {
            min: 0,
            max: 64,
            step: 4,
            unit: "px",
          },
          helpText: "Gap between cards vertically",
        },
        {
          type: "select",
          name: "loadMoreBehavior",
          label: "Load more behavior",
          configs: {
            options: [
              { value: "infinite-scroll", label: "Infinite scroll" },
              { value: "button-click", label: "Button click" },
            ],
          },
          defaultValue: "infinite-scroll",
        },
        {
          type: "text",
          name: "loadPrevText",
          label: "Load previous text",
          defaultValue: "↑ Load previous",
          placeholder: "↑ Load previous",
        },
        {
          type: "text",
          name: "loadMoreText",
          label: "Load more text",
          defaultValue: "Load more ↓",
          placeholder: "Load more ↓",
          condition: (data: ProductGridData) =>
            data.loadMoreBehavior === "button-click",
        },
      ],
    },
  ],
});

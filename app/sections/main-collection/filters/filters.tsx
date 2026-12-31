import * as Accordion from "@radix-ui/react-accordion";
import { isFilterInputActive } from "@shopify/hydrogen";
import { useCollection } from "@shopify/hydrogen/react";
import type { Filter } from "@shopify/hydrogen/storefront-api-types";
import { useTranslation } from "@weaverse/hydrogen/react-router";
import clsx from "clsx";
import { useState } from "react";
import { useLoaderData } from "react-router";
import type { CollectionQuery } from "~/routes/collections/collection-query";
import { Button } from "~/components/button";
import { Icon } from "~/components/icon";
import { ScrollArea } from "~/components/scroll-area";
import type { AppliedFilter } from "~/types/others";
import { cn } from "~/utils/cn";
import {
  getFilterNames,
  isOptionIn,
  isOptionInSetting,
  OPTIONS_AS_SWATCH,
} from "~/utils/product";
import { FilterItem } from "./filter-item";
import { PriceRangeFilter } from "./price-range-filter";

export interface FiltersProps {
  className?: string;
  expandFilters?: boolean;
  showFiltersCount?: boolean;
  enableSwatches?: boolean;
  displayAsButtonFor?: string;
  filterItemsLimit?: number;
}

export function Filters({
  className,
  expandFilters = true,
  showFiltersCount = true,
  enableSwatches = true,
  displayAsButtonFor = "Size, More filters",
  filterItemsLimit = 10,
}: FiltersProps) {
  const { collection, appliedFilters } = useLoaderData<
    CollectionQuery & {
      collections: Array<{ handle: string; title: string }>;
      appliedFilters: AppliedFilter[];
    }
  >();
  const appliedFiltersKeys = JSON.stringify(
    appliedFilters.map(({ filter }) => filter),
  );
  const filters = collection.products.filters as Filter[];

  return (
    <ScrollArea className="flex-1" size="sm">
      <Accordion.Root
        type="multiple"
        className={cn("divide-y divide-gray-300 pr-3", className)}
        key={
          collection.id + appliedFiltersKeys + expandFilters + showFiltersCount
        }
        defaultValue={expandFilters ? filters.map((filter) => filter.id) : []}
      >
        {filters.map((filter: Filter) => {
          const names = getFilterNames(filter);
          const asSwatch =
            enableSwatches &&
            names.some((name) => isOptionIn(OPTIONS_AS_SWATCH, name));
          const asButton = names.some((name) =>
            isOptionInSetting(displayAsButtonFor, name),
          );

          return (
            <Accordion.Item
              key={filter.id}
              value={filter.id}
              className="w-full py-6"
            >
              <Accordion.Trigger className="flex w-full items-center justify-between data-[state=open]:[&>svg]:rotate-90">
                <span className="uppercase">{filter.label}</span>
                <Icon
                  name="caret-right"
                  className="h-4 w-4 rotate-0 transition-transform"
                />
              </Accordion.Trigger>
              <Accordion.Content
                className={clsx([
                  "overflow-hidden",
                  "[--expand-to:var(--radix-accordion-content-height)]",
                  "[--collapse-from:var(--radix-accordion-content-height)]",
                  "data-[state=closed]:animate-collapse",
                  "data-[state=open]:animate-expand",
                ])}
              >
                <div
                  className={clsx(
                    "flex pt-4",
                    asSwatch || asButton
                      ? "flex-wrap gap-1.5"
                      : "flex-col gap-2",
                  )}
                >
                  {filter.type === "PRICE_RANGE" ? (
                    <PriceRangeFilter
                      collection={collection as CollectionQuery["collection"]}
                    />
                  ) : (
                    <FilterValues
                      options={filter.values}
                      displayAs={
                        asSwatch ? "swatch" : asButton ? "button" : "list-item"
                      }
                      showFiltersCount={showFiltersCount}
                      limit={filterItemsLimit || 10}
                    />
                  )}
                </div>
              </Accordion.Content>
            </Accordion.Item>
          );
        })}
      </Accordion.Root>
    </ScrollArea>
  );
}

function FilterValues({
  options,
  displayAs,
  showFiltersCount,
  limit,
}: {
  options: Filter["values"];
  displayAs: "swatch" | "button" | "list-item";
  showFiltersCount: boolean;
  limit: number;
}) {
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState(false);
  const activeFilters = useCollection((state) => state.filters);
  const hasMore = options.length > limit;

  // Always show applied/checked items even if beyond the limit
  const visibleOptions = expanded
    ? options
    : options.filter((option, index) => {
        if (index < limit) {
          return true;
        }
        // Keep applied filters visible even beyond limit
        return isFilterInputActive(activeFilters, option.input as string);
      });

  return (
    <>
      {visibleOptions.map((option) => (
        <FilterItem
          // Not the ID: Shopify can give two translated values the same one.
          key={option.input as string}
          displayAs={displayAs}
          option={option}
          showFiltersCount={showFiltersCount}
        />
      ))}
      {hasMore && (
        <div className="w-full">
          <Button
            variant="underline"
            animate={false}
            className="mt-2 text-sm"
            onClick={() => setExpanded(!expanded)}
          >
            {expanded
              ? t("collection.showLess")
              : `${t("collection.showMore")} (+${options.length - visibleOptions.length})`}
          </Button>
        </div>
      )}
    </>
  );
}

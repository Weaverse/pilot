import { parseCollectionParams } from "@shopify/hydrogen";
import { CollectionProvider } from "@shopify/hydrogen/react";
import type { ReactNode } from "react";
import { useNavigate, useSearchParams } from "react-router";

/**
 * Hydrogen's collection store for a product listing: filters and sort live in
 * the URL (`filter.p.*`/`filter.v.*`, `sort_by`), changes navigate client-side,
 * and `useCollection().status` reads `loading` until the loader catches up.
 * Pages are not part of the store: `Pagination` keeps the `after`/`before`
 * cursors, which the store drops on every filter or sort change.
 *
 * It also sends Shopify's `shopify:collection:view` Standard Event once per
 * collection and `shopify:collection:update` for each filter or sort change
 * made through the store. A plain link to a filtered URL sends no update.
 */
export function CollectionBrowseProvider({
  id,
  handle,
  productsCount,
  dataSearch,
  children,
}: {
  /** The collection's GID, or `null` for a listing without a collection. */
  id: string | null;
  handle: string;
  /** The number of products in the results the loader returned. */
  productsCount: number;
  /** The search string the loader queried products for. */
  dataSearch: string;
  children: ReactNode;
}) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  return (
    <CollectionProvider
      data={{ id, handle, productsCount, dataSearch }}
      urlSearch={searchParams.toString()}
      onChange={(search, strategy) => {
        // The first filter or sort adds a history entry and later ones replace
        // it, so one Back returns to the unfiltered listing. Hydrogen asks to
        // replace whenever the URL has any param, but a page cursor (infinite
        // scroll) or a campaign tag is still the unfiltered listing: replacing
        // that entry would make Back leave the collection.
        const leavesUnfilteredListing =
          !hasFilterOrSort(searchParams) &&
          new URLSearchParams(search).toString() !== searchParams.toString();
        // `search` already starts with `?`, or is empty when nothing is left.
        navigate(
          { search },
          {
            preventScrollReset: true,
            replace: strategy === "replace" && !leavesUnfilteredListing,
          },
        );
      }}
    >
      {children}
    </CollectionProvider>
  );
}

function hasFilterOrSort(params: URLSearchParams) {
  const { filters, sortKey } = parseCollectionParams(params);
  return filters.length > 0 || sortKey !== undefined;
}

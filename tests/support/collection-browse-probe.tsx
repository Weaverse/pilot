import { useCollectionActions } from "@shopify/hydrogen/react";
import { useEffect, useState } from "react";
import { useLocation } from "react-router";
import { CollectionBrowseProvider } from "../../app/components/product-grid/collection-browse";

/**
 * Drives the collection store the way a shopper does and reports every URL it
 * navigates to as a request, which is what `apiRequestsFrom` records.
 *
 * `#settled` becomes clickable once `changes` navigations have been reported,
 * so a test waits for the last one instead of guessing a delay.
 */
export function CollectionBrowseProbe({ changes }: { changes: number }) {
  const { search } = useLocation();
  return (
    <CollectionBrowseProvider handle="shoes" dataSearch={search}>
      <Controls changes={changes} />
    </CollectionBrowseProvider>
  );
}

function Controls({ changes }: { changes: number }) {
  const { search } = useLocation();
  const { setSortByValue, toggleFilterInput } = useCollectionActions();
  const [reported, setReported] = useState(0);

  useEffect(() => {
    if (!search) return;
    fetch(`/api/browse${search}`).then(() => setReported((n) => n + 1));
  }, [search]);

  return (
    <>
      <button
        type="button"
        id="sort"
        onClick={() => setSortByValue("price-ascending")}
      >
        Sort
      </button>
      <button
        type="button"
        id="filter"
        onClick={() => toggleFilterInput('{"available":true}')}
      >
        Filter
      </button>
      <button
        type="button"
        id="filter-after-sort"
        disabled={reported < 1}
        onClick={() => toggleFilterInput('{"available":true}')}
      >
        Filter after sort
      </button>
      <button type="button" id="settled" disabled={reported < changes}>
        Settled
      </button>
    </>
  );
}

import { useCollection, useCollectionActions } from "@shopify/hydrogen/react";
import { type ComponentProps, useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { CollectionBrowseProvider } from "../../app/components/product-grid/collection-browse";
import { Pagination } from "../../app/components/pagination";
import { CollectionView } from "../../app/components/root/analytics-views";
import ProductGrid from "../../app/sections/main-collection/product-grid";

const SHOES = { id: "gid://shopify/Collection/1", handle: "shoes" };
const HATS = { id: "gid://shopify/Collection/2", handle: "hats" };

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
    <CollectionBrowseProvider
      id={SHOES.id}
      handle={SHOES.handle}
      productsCount={34}
      dataSearch={search}
    >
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

/** What a shopper does on a collection page, one step per click on `#next`. */
export type BrowseStep =
  | "sort"
  | "filter"
  | "remove-chip"
  | "double-click-chip"
  | "filter-on-and-off"
  | "clear-all"
  | "scroll"
  | "back"
  | "forward"
  | "next-collection";

/**
 * Runs `steps`, one per click on `#next`, and reports as requests:
 * - `/api/history`: the history index, search, store state and number of listed
 *   products after each step;
 * - `/api/event`: every collection event, on Shopify's Standard Events and on
 *   the analytics bus.
 *
 * The filter chips and "Clear all filters" are the real ones of the product
 * grid section, which reads `JOURNEY_LOADER_DATA`. The probe lists the products
 * itself, with the real `Pagination`, so no product card has to render.
 *
 * `#next` is enabled once the previous step has settled, so clicking it once
 * more after the last step waits for that step's reports.
 */
export function CollectionJourneyProbe({
  steps,
  listing = false,
}: {
  steps: BrowseStep[];
  /** Render a listing without a collection, like `/products`. */
  listing?: boolean;
}) {
  const { search } = useLocation();
  const [collection, setCollection] = useState(SHOES);
  const [ready, setReady] = useState(false);

  // Listen before the provider mounts and sends its view event.
  useEffect(() => {
    listenForCollectionEvents();
    setReady(true);
  }, []);
  if (!ready) return <p>Loading</p>;

  return (
    <CollectionBrowseProvider
      id={listing ? null : collection.id}
      handle={listing ? "all-products" : collection.handle}
      // Fewer products match once a filter is on.
      productsCount={search.includes("filter.") ? 12 : 34}
      dataSearch={search}
    >
      <Journey steps={steps} onNextCollection={() => setCollection(HATS)} />
      {listing ? null : <CollectionView collection={collection} />}
    </CollectionBrowseProvider>
  );
}

const AVAILABLE = { available: true };

/** Clicks the grid's link whose text is `text`, as a shopper would. */
function clickGridLink(text: string) {
  const link = [...document.querySelectorAll("a")].find(
    (a) => a.textContent === text,
  );
  if (!link) throw new Error(`No "${text}" link in the product grid`);
  link.click();
}

/** The first page of two products, or the second one after its cursor. */
function connectionFor(search: string) {
  const isSecondPage = search.includes("after=");
  return {
    nodes: isSecondPage ? ["c", "d"] : ["a", "b"],
    pageInfo: {
      startCursor: isSecondPage ? "c" : "a",
      endCursor: isSecondPage ? "d" : "b",
      hasPreviousPage: isSecondPage,
      hasNextPage: !isSecondPage,
    },
  };
}

interface JourneyProps {
  steps: BrowseStep[];
  onNextCollection: () => void;
}

function Journey(props: JourneyProps) {
  const { search } = useLocation();
  return (
    <>
      <Pagination connection={connectionFor(search)}>
        {({ nodes, nextPageUrl, state }) => (
          <Steps
            {...props}
            products={nodes.length}
            nextPageUrl={nextPageUrl}
            nextPageState={state}
          />
        )}
      </Pagination>
      <ProductGrid
        {...({} as ComponentProps<typeof ProductGrid>)}
        loadMoreBehavior="button-click"
      />
    </>
  );
}

function Steps({
  steps,
  onNextCollection,
  products,
  nextPageUrl,
  nextPageState,
}: JourneyProps & {
  products: number;
  nextPageUrl: string;
  nextPageState: unknown;
}) {
  const location = useLocation();
  const navigate = useNavigate();
  const { status, filters, sortKey } = useCollection();
  const { setSortByValue, toggleFilter } = useCollectionActions();
  const [done, setDone] = useState(0);
  const [reported, setReported] = useState(0);
  const settled = status === "idle";

  useEffect(() => {
    if (done === reported || !settled) return;
    // `done` changes before the router commits, so wait for its history entry.
    const timer = setTimeout(() => {
      const params = new URLSearchParams({
        index: String(window.history.state?.idx ?? 0),
        search: window.location.search,
        state: [sortKey, ...filters.map((filter) => JSON.stringify(filter))]
          .filter(Boolean)
          .join(" "),
        products: String(products),
      });
      fetch(`/api/history?${params}`).then(() => setReported(done));
    }, 50);
    return () => clearTimeout(timer);
  }, [done, reported, settled, sortKey, filters, location, products]);

  function run(step: BrowseStep) {
    const actions: Record<BrowseStep, () => void> = {
      sort: () => setSortByValue("price-ascending"),
      filter: () => toggleFilter(AVAILABLE),
      "remove-chip": () => clickGridLink("In stock"),
      "double-click-chip": () => {
        clickGridLink("In stock");
        // The browser sends the second click as an event of its own.
        setTimeout(() => clickGridLink("In stock"));
      },
      "filter-on-and-off": () => {
        toggleFilter(AVAILABLE);
        toggleFilter(AVAILABLE);
      },
      "clear-all": () => clickGridLink("Clear all filters"),
      // What infinite scroll does when the next page comes into view.
      scroll: () =>
        navigate(nextPageUrl, { replace: true, state: nextPageState }),
      back: () => navigate(-1),
      forward: () => navigate(1),
      "next-collection": onNextCollection,
    };
    // Outside this click's own event, so React handles each click separately.
    setTimeout(() => {
      actions[step]();
      setDone(done + 1);
    });
  }

  return (
    <button
      type="button"
      id="next"
      disabled={reported < done}
      onClick={() => {
        if (steps[done]) run(steps[done]);
      }}
    >
      Next
    </button>
  );
}

function listenForCollectionEvents() {
  // `<ShopifyScripts>` registers this element, and the provider sends no view
  // event without it.
  customElements.define("shopify-view-event", class extends HTMLElement {});
  const report = (type: string, detail: unknown) =>
    fetch(
      `/api/event?${new URLSearchParams({ type, detail: JSON.stringify(detail) })}`,
    );

  document.addEventListener("shopify:collection:view", (event) =>
    report("view", (event as unknown as { payload: object }).payload),
  );
  document.addEventListener("shopify:collection:update", (event) => {
    const { promise, ...payload } = (
      event as unknown as { payload: { promise: Promise<object> } }
    ).payload;
    report("update", payload);
    promise.then((result) => report("updated", result));
  });
  window.Shopify = {
    ...window.Shopify,
    analytics: {
      publish: (name: string, payload: unknown) => report(name, payload),
    },
  } as unknown as typeof window.Shopify;
}

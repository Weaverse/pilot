import { expect, test } from "@playwright/test";
import { apiRequestsFrom, closeSharedBrowser } from "../support/browser-render";
import type { BrowseStep } from "../support/collection-browse-probe";

test.afterAll(closeSharedBrowser);

/** Shopify's Standard Events module, which Hydrogen loads from the CDN. */
const STANDARD_EVENTS = `
  const event = (type) => class extends Event {
    constructor(payload) {
      super(type);
      this.payload = payload;
    }
  };
  export const CollectionViewEvent = event("shopify:collection:view");
  export const CollectionUpdateEvent = event("shopify:collection:update");
`;

/** What the product grid section reads: two applied filters and no products. */
const LOADER_DATA = {
  collection: {
    products: {
      nodes: [],
      pageInfo: {
        startCursor: null,
        endCursor: null,
        hasNextPage: false,
        hasPreviousPage: false,
      },
    },
  },
  appliedFilters: [
    { filter: { available: true }, label: "In stock" },
    { filter: { price: { min: 10 } }, label: "$10" },
  ],
};

/**
 * Walks through `steps` on a collection page in a real browser. Returns where
 * each step left the shopper, and every collection event sent on the way.
 */
async function journey(steps: BrowseStep[], { listing = false } = {}) {
  const requests = await apiRequestsFrom({
    entry: "../tests/support/collection-browse-probe.tsx",
    exportName: "CollectionJourneyProbe",
    props: { steps, listing },
    rootData: LOADER_DATA,
    pathname: "/collections/shoes",
    wrapInTranslationProvider: false,
    click: [...steps.map(() => "#next"), "#next"],
    modules: {
      "https://cdn.shopify.com/storefront/standard-events.js": STANDARD_EVENTS,
    },
  });
  const reports = (path: string) =>
    requests
      .map((url) => new URL(url, "https://shop.test"))
      .filter((url) => url.pathname === path)
      .map((url) => Object.fromEntries(url.searchParams));

  return {
    history: reports("/api/history").map(
      ({ index, search, state, products }) => ({
        search,
        state,
        index: Number(index),
        products: Number(products),
      }),
    ),
    events: reports("/api/event").map(({ type, detail }) => ({
      type,
      ...(JSON.parse(detail) as object),
    })),
  };
}

const SORTED = "?sort_by=price-ascending";
const FILTERED = "?filter.v.availability=1";
const AVAILABLE = '{"available":true}';

test("one Back undoes every filter and sort change", async () => {
  const { history } = await journey(["sort", "filter", "back", "forward"]);

  expect(history.map(({ index }) => index)).toEqual([1, 1, 0, 1]);
  expect(history[0]).toMatchObject({ search: SORTED, state: "PRICE" });
  expect(history[2]).toMatchObject({ search: "", state: "" });
  // The controls follow the URL after Back and Forward.
  expect(history[3].search).toBe(history[1].search);
  expect(history[3].state).toBe(`PRICE ${AVAILABLE}`);
});

test("Back returns to the pages loaded before the first filter", async () => {
  // Infinite scroll writes a cursor to the URL. Replacing that entry would
  // make Back leave the collection.
  const { history } = await journey(["scroll", "filter", "sort", "back"]);

  expect(history.map(({ index }) => index)).toEqual([0, 1, 1, 0]);
  expect(history[1].search).toBe(FILTERED);
  expect(history[3].search).toBe("?after=b");
  // Both loaded pages are listed again, not only the one after the cursor.
  expect(history.map(({ products }) => products)).toEqual([4, 2, 2, 4]);
});

test("a filter turned on and off again keeps the loaded pages in Back", async () => {
  const { history } = await journey(["scroll", "filter-on-and-off", "back"]);

  expect(history.map(({ index }) => index)).toEqual([0, 1, 0]);
  expect(history[2]).toMatchObject({ search: "?after=b", products: 4 });
});

test("Back restores a removed filter and cleared filters", async () => {
  for (const step of [
    "remove-chip",
    "double-click-chip",
    "clear-all",
  ] as const) {
    const { history } = await journey(["filter", step, "back"]);

    expect(history, step).toMatchObject([
      { index: 1, search: FILTERED, state: AVAILABLE },
      { index: 2, search: "", state: "" },
      { index: 1, search: FILTERED, state: AVAILABLE },
    ]);
  }
});

const SHOES = {
  id: "gid://shopify/Collection/1",
  handle: "shoes",
  productsCount: 34,
};

test("opening a collection sends one view on each transport", async () => {
  const { events } = await journey([]);

  expect(events).toHaveLength(2);
  expect(events).toContainEqual({ type: "view", collection: SHOES });
  expect(events).toContainEqual({
    type: "collection_viewed",
    collection: { id: SHOES.id, handle: "shoes" },
  });
});

test("each filter and sort change sends one update and no view", async () => {
  const { events } = await journey(["sort", "filter", "remove-chip"]);

  expect(events.filter(({ type }) => type === "view")).toHaveLength(1);
  expect(
    events.filter(({ type }) => type === "collection_viewed"),
  ).toHaveLength(1);
  expect(events.filter(({ type }) => type === "update")).toEqual([
    { type: "update", collection: SHOES, sortKey: "PRICE" },
    {
      type: "update",
      collection: SHOES,
      sortKey: "PRICE",
      productFilters: [{ available: true }],
    },
    {
      type: "update",
      collection: { ...SHOES, productsCount: 12 },
      sortKey: "PRICE",
    },
  ]);
  expect(events.filter(({ type }) => type === "updated")).toEqual([
    { type: "updated", productsCount: 34 },
    { type: "updated", productsCount: 12 },
    { type: "updated", productsCount: 34 },
  ]);
});

test("clearing all filters sends one update", async () => {
  const { events } = await journey(["filter", "clear-all"]);

  expect(events.filter(({ type }) => type === "update")).toHaveLength(2);
});

test("Back and infinite scroll send no update", async () => {
  const { events } = await journey(["scroll", "sort", "back"]);

  expect(events.filter(({ type }) => type === "update")).toHaveLength(1);
});

test("moving to another collection sends its view", async () => {
  const { events } = await journey(["next-collection"]);

  expect(events.filter(({ type }) => type === "view")).toMatchObject([
    { collection: { handle: "shoes" } },
    { collection: { handle: "hats" } },
  ]);
});

test("the all-products listing has no collection ID", async () => {
  const { events } = await journey(["sort"], { listing: true });

  const collection = { id: null, handle: "all-products", productsCount: 34 };
  expect(events.filter(({ type }) => type !== "updated")).toEqual([
    { type: "view", collection },
    { type: "update", collection, sortKey: "PRICE" },
  ]);
});

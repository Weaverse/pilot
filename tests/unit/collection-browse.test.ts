import { expect, test } from "@playwright/test";
import {
  parseCollectionParams,
  serializeCollectionParams,
} from "@shopify/hydrogen";
import { getPaginationVariables } from "../../app/utils/pagination";
import { getLegacyBrowseRedirect } from "../../app/routes/collections/utils";
import { apiRequestsFrom, closeSharedBrowser } from "../support/browser-render";

test.afterAll(closeSharedBrowser);

function legacy(path: string) {
  return getLegacyBrowseRedirect(new URL(path, "https://shop.test"));
}

test("pre-2026.10 filter and sort URLs redirect to Liquid-compatible params", () => {
  const target = legacy(
    `/de-de/collections/shoes?${new URLSearchParams([
      ["filter.productVendor", '"Nike"'],
      ["filter.variantOption", '{"name":"Color","value":"Red"}'],
      ["filter.price", '{"min":10,"max":50}'],
      ["filter.available", "true"],
      ["sort", "price-high-low"],
      ["cursor", "abc"],
      ["direction", "next"],
      ["utm_source", "mail"],
    ])}`,
  );
  expect(target).not.toBeNull();
  const url = new URL(target as string, "https://shop.test");

  expect(url.pathname).toBe("/de-de/collections/shoes");
  expect(url.searchParams.get("utm_source")).toBe("mail");
  expect(url.searchParams.has("cursor")).toBe(false);
  expect(url.searchParams.has("direction")).toBe(false);
  expect(parseCollectionParams(url.searchParams)).toEqual({
    filters: [
      { price: { min: 10, max: 50 } },
      { available: true },
      { productVendor: "Nike" },
      { variantOption: { name: "Color", value: "Red" } },
    ],
    sortKey: "PRICE",
    reverse: true,
  });
});

test("legacy default sorts drop the param", () => {
  expect(legacy("/collections/all?sort=featured")).toBe("/collections/all");
  expect(legacy("/products?sort=relevance&q=x")).toBe("/products?q=x");
  expect(legacy("/products?sort=newest")).toBe(
    "/products?sort_by=created-descending",
  );
});

test("current URLs do not redirect", () => {
  expect(
    legacy(
      "/collections/all?filter.p.vendor=Nike&filter.v.price.gte=10&sort_by=best-selling&after=abc",
    ),
  ).toBeNull();
  expect(legacy("/collections/all")).toBeNull();
});

test("pagination reads the after/before cursors", () => {
  const vars = (search: string) =>
    getPaginationVariables(new Request(`https://shop.test/products${search}`), {
      pageBy: 12,
    });

  expect(vars("")).toEqual({ first: 12, endCursor: null });
  expect(vars("?after=abc")).toEqual({ first: 12, endCursor: "abc" });
  expect(vars("?before=xyz")).toEqual({ last: 12, startCursor: "xyz" });
});

test("category filters round-trip through the URL", () => {
  const category = { category: { id: "gid://shopify/TaxonomyCategory/aa-1" } };
  const params = serializeCollectionParams({
    filters: [category],
    sortKey: undefined,
    reverse: false,
  });

  expect(parseCollectionParams(params).filters).toEqual([category]);

  const legacyTarget = legacy(
    `/collections/all?filter.category=${encodeURIComponent(
      JSON.stringify(category.category),
    )}`,
  );
  expect(
    parseCollectionParams(
      new URL(legacyTarget as string, "https://shop.test").searchParams,
    ).filters,
  ).toEqual([category]);
});

/** The search params of each URL the collection store navigates to. */
async function browse(...click: string[]) {
  const requests = await apiRequestsFrom({
    entry: "../tests/support/collection-browse-probe.tsx",
    exportName: "CollectionBrowseProbe",
    props: { changes: click.length },
    pathname: "/collections/shoes",
    wrapInTranslationProvider: false,
    click: [...click, "#settled"],
  });
  return requests.map((url) =>
    Object.fromEntries(new URL(url, "https://shop.test").searchParams),
  );
}

test("sorting navigates to a param the loader can read", async () => {
  // Hydrogen's search string already starts with `?`. A second one becomes part
  // of the first param's name (`?sort_by`), so the loader ignores that param
  // and the shopper's choice silently does nothing.
  expect(await browse("#sort")).toEqual([{ sort_by: "price-ascending" }]);
});

test("a first filter navigates to a param the loader can read", async () => {
  expect(await browse("#filter")).toEqual([{ "filter.v.availability": "1" }]);
});

test("a filter keeps the sort the shopper already chose", async () => {
  expect((await browse("#sort", "#filter-after-sort")).at(-1)).toEqual({
    "filter.v.availability": "1",
    sort_by: "price-ascending",
  });
});

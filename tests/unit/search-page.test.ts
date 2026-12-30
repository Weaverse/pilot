import { expect, test } from "@playwright/test";
import { createElement, type ReactElement } from "react";
import type { LoaderFunctionArgs } from "react-router";
import { loadAppModule, renderInApp } from "../support/render-app";

/**
 * The search page: Shopify's `search` query with the shopper's own term, and
 * its tracking parameters on every link to a result, so Shopify can attribute
 * sales to the search.
 */

type SearchRoute = {
  loader: (
    args: LoaderFunctionArgs,
  ) => Promise<{ data: Record<string, unknown> }>;
};

const TRACKING = "_pos=1&_sid=abc&_ss=r";
const PRODUCT = {
  __typename: "Product",
  id: "gid://shopify/Product/1",
  title: "Jacket",
  handle: "jacket",
  vendor: "Acme",
  publishedAt: "2020-01-01T00:00:00Z",
  images: { nodes: [] },
  badges: [],
  options: [
    {
      name: "Size",
      optionValues: ["S", "M", "L"].map((name) => ({ name })),
    },
  ],
  priceRange: {
    minVariantPrice: { amount: "10.0", currencyCode: "USD" },
    maxVariantPrice: { amount: "10.0", currencyCode: "USD" },
  },
  selectedOrFirstAvailableVariant: {
    selectedOptions: [{ name: "Size", value: "S" }],
    price: { amount: "10.0", currencyCode: "USD" },
  },
  trackingParameters: TRACKING,
};
const PAGE_INFO = { hasNextPage: true, hasPreviousPage: false };

async function search(url: string) {
  const { loader } = await loadAppModule<SearchRoute>(
    "routes/search/index.tsx",
  );
  const calls: Record<string, unknown>[] = [];
  const storefront = {
    graphql: async (
      _document: string,
      { variables }: { variables: Record<string, unknown> },
    ) => {
      calls.push(variables);
      return {
        data: {
          products: { totalCount: 42, nodes: [PRODUCT], pageInfo: PAGE_INFO },
          articles: {
            nodes: [{ __typename: "Article", id: "a", title: "Story" }],
          },
          pages: { nodes: [] },
          collections: { nodes: [] },
          featuredProducts: { nodes: [] },
        },
      };
    },
  };
  const { data } = await loader({
    request: new Request(url),
    params: {},
    context: { storefront },
  } as unknown as LoaderFunctionArgs);
  return { data, calls };
}

test("the shopper's own term is searched and every match is counted", async () => {
  const { data, calls } = await search(
    "https://shop.test/search?q=%20jaket%20",
  );

  expect(calls).toHaveLength(1);
  expect(calls[0]).toMatchObject({
    searchTerm: "jaket",
    collectionQuery: "title:*jaket*",
    first: 16,
  });
  expect(data.counts).toEqual({
    products: 42,
    articles: 1,
    pages: 0,
    collections: 0,
  });
});

test("the next page keeps the term and passes the cursor", async () => {
  const { calls } = await search("https://shop.test/search?q=jaket&after=c1");
  expect(calls[0]).toMatchObject({ searchTerm: "jaket", endCursor: "c1" });
});

test("an empty term searches nothing", async () => {
  const { data, calls } = await search("https://shop.test/search?q=%20");
  expect(calls.some((variables) => "searchTerm" in variables)).toBe(false);
  expect(data.counts).toMatchObject({ products: 0 });
});

/** The query strings of every link in `Component`'s HTML that `match`es. */
async function linkQueries(
  entry: string,
  name: string,
  props: object,
  match: string,
) {
  const module =
    await loadAppModule<Record<string, (props: object) => ReactElement>>(entry);
  const html = await renderInApp(
    {
      weaverseTheme: {
        theme: {
          pcardShowOptionValues: true,
          pcardOptionToShow: "Size",
          pcardMaxOptionValues: 1,
        },
      },
    },
    () => createElement(module[name], props),
  );
  return [...html.matchAll(/href="([^"]+)"/g)]
    .map(([, href]) => href.replaceAll("&amp;", "&"))
    .filter((href) => href.startsWith(match))
    .map((href) => href.slice(match.length));
}

test("every link of a result carries the search's tracking parameters", async () => {
  expect(
    await linkQueries(
      "components/product-card/index.tsx",
      "ProductCard",
      { product: PRODUCT, trackingParameters: TRACKING },
      "/products/jacket",
    ),
  ).toEqual([`?${TRACKING}&Size=S`, `?${TRACKING}&Size=S`, `?${TRACKING}`]);

  const article = {
    id: "a",
    title: "Story",
    handle: "story",
    blog: { handle: "news" },
    publishedAt: "2020-01-01T00:00:00Z",
    trackingParameters: TRACKING,
  };
  expect(
    await linkQueries(
      "routes/search/articles-grid.tsx",
      "ArticlesGrid",
      { articles: [article] },
      "/blogs/news/story",
    ),
  ).toEqual(Array(3).fill(`?${TRACKING}`));

  const page = { id: "p", title: "About", handle: "about", body: "Hi" };
  expect(
    await linkQueries(
      "routes/search/pages-list.tsx",
      "PagesList",
      { pages: [{ ...page, trackingParameters: TRACKING }] },
      "/pages/about",
    ),
  ).toEqual(Array(3).fill(`?${TRACKING}`));
});

test("a product card outside search results keeps its plain links", async () => {
  expect(
    await linkQueries(
      "components/product-card/index.tsx",
      "ProductCard",
      { product: PRODUCT },
      "/products/jacket",
    ),
  ).toEqual(["?Size=S", "?Size=S", ""]);
});

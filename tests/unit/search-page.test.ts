import { expect, test } from "@playwright/test";
import { createElement, type ReactElement } from "react";
import { CACHE_NONE } from "../../app/utils/cache";
import { getFullPageCacheControl } from "../../app/utils/full-page-cache";
import { withTrackingParams } from "../../app/utils/search-tracking";
import {
  loadAppModule,
  loadComponent,
  renderInApp,
} from "../support/render-app";

const PAGE_INFO = {
  startCursor: "a",
  endCursor: "b",
  hasNextPage: true,
  hasPreviousPage: false,
};
const PRODUCT = {
  __typename: "Product",
  id: "gid://shopify/Product/1",
  title: "Bomber Jacket",
  handle: "bomber-jacket",
  trackingParameters: "_pos=1&_sid=abc&_ss=r",
  publishedAt: "2020-01-01T00:00:00Z",
  images: { nodes: [] },
  badges: [],
  options: [],
  priceRange: {
    minVariantPrice: { amount: "10.0", currencyCode: "USD" },
    maxVariantPrice: { amount: "10.0", currencyCode: "USD" },
  },
};

interface SearchCall {
  variables: Record<string, unknown>;
  cache: unknown;
}

/** Runs the search page's loader against a store answering `searchPage`. */
async function search(path: string) {
  const { loader } = await loadAppModule<{
    loader: (args: unknown) => Promise<{
      data: {
        searchTerm: string;
        counts: Record<string, number>;
        products: { nodes: unknown[] };
      };
    }>;
  }>("routes/search/index.tsx");
  const calls: SearchCall[] = [];
  const storefront = {
    graphql: async (_document: unknown, { variables, cache }: SearchCall) => {
      if (!("searchTerm" in (variables ?? {}))) {
        return { data: { featuredProducts: { nodes: [] } } };
      }
      calls.push({ variables, cache });
      return {
        data: {
          products: { totalCount: 49, nodes: [PRODUCT], pageInfo: PAGE_INFO },
          articles: { nodes: [] },
          pages: { nodes: [] },
          collections: { nodes: [] },
        },
      };
    },
  };
  const { data } = await loader({
    request: new Request(`https://shop.test${path}`),
    context: { storefront },
    params: {},
  });
  return { data, calls };
}

test("searches Shopify with the shopper's own term", async () => {
  const { calls } = await search("/search?q=%20jackets%20");

  expect(calls).toHaveLength(1);
  expect(calls[0].variables.searchTerm).toBe("jackets");
});

test("every search reaches Shopify, so it is recorded", async () => {
  const { calls } = await search("/search?q=jackets");

  expect(calls[0].cache).toEqual(CACHE_NONE);
  for (const path of ["/search?q=jackets", "/de-de/search?q=jackets"]) {
    const request = new Request(`https://shop.test${path}`);
    expect(getFullPageCacheControl(request, 200)).toBeNull();
  }
});

test("counts every matching product, not only the first page", async () => {
  const { data } = await search("/search?q=jackets");

  expect(data.counts.products).toBe(49);
  expect(data.products.nodes).toHaveLength(1);
});

test("a blank term doesn't list the whole store", async () => {
  const { data, calls } = await search("/search?q=%20%20");

  expect(calls).toHaveLength(0);
  expect(data.counts.products).toBe(0);
});

test("a result's product links carry Shopify's search tracking", async () => {
  const { ProductCard } = await loadComponent<{
    ProductCard: (props: Record<string, unknown>) => ReactElement;
  }>("components/product-card/index.tsx");
  const html = await renderInApp(
    {
      weaverseTheme: { theme: {}, staticContent: {}, merchantOverrides: null },
    },
    () =>
      createElement(ProductCard, {
        product: PRODUCT,
        trackingParameters: PRODUCT.trackingParameters,
      }),
  );
  const links = [...html.matchAll(/href="(\/products\/[^"]*)"/g)];

  expect(links.length).toBeGreaterThan(0);
  for (const [, href] of links) {
    expect(href).toContain("_pos=1&amp;_sid=abc&amp;_ss=r");
  }
});

test("tracking comes before the link's own params", () => {
  expect(withTrackingParams("_pos=1", "Size=M")).toBe("?_pos=1&Size=M");
  expect(withTrackingParams(null, "Size=M")).toBe("?Size=M");
  expect(withTrackingParams(undefined, "")).toBe("");
});
